"""Topic tagging for the "top topics" panel.

1) (optional) ask the LLM to pick a topic from the fixed list,
2) otherwise / on any failure, fall back to keyword rules (English + French).
It always returns something, so a question row is never lost."""
import asyncio
import logging
import re

from . import config, llm_client

log = logging.getLogger("agricol.topics")

TOPICS = ["irrigation", "pests", "diseases", "fertilizer", "soil",
          "harvest", "planting", "weather", "other"]

# Order matters: on a tie, the earlier topic wins.
_PATTERNS = {
    "irrigation": r"irrigat\w*|water\w*|drip|sprinkl\w*|moisture|arros\w*|humidit\w*",
    "pests":      r"pest\w*|insect\w*|aphid\w*|bugs?|worm\w*|locust\w*|rodent\w*|parasit\w*"
                  r"|ravageur\w*|puceron\w*",
    "diseases":   r"disease\w*|fung\w*|blight|mildew\w*|rot|rots|rotting|mou?ld|wilt\w*|virus\w*"
                  r"|infect\w*|spots?|yellow\w*|maladie\w*|champignon\w*|mildiou|pourriture",
    "fertilizer": r"fertili[sz]\w*|npk|nitrogen|phosph\w*|potassium|compost\w*|manure"
                  r"|engrais|azote|amendement\w*",
    "soil":       r"soil|clay|sandy|loam\w*|ph|erosion|sol|terre|argile|sableux",
    "harvest":    r"harvest\w*|yield\w*|ripe\w*|ripen\w*|storage|r[ée]colt\w*|rendement\w*|maturit\w*",
    "planting":   r"plant\w*|sow\w*|seed\w*|grow\w*|germinat\w*|spacing|semis|semer|semence\w*"
                  r"|cultiv\w*|crop\w*|rotation",
    "weather":    r"weather|rain\w*|frost|drought|heat\w*|climate|temperature|wind\w*|hail"
                  r"|m[ée]t[ée]o|pluie|s[ée]cheresse|gel",
}
_COMPILED = {t: re.compile(rf"\b(?:{p})\b", re.IGNORECASE) for t, p in _PATTERNS.items()}

_sem = asyncio.Semaphore(config.MAX_CONCURRENT_CLASSIFY)


def keyword_topic(text: str) -> str:
    """Most keyword hits wins. The topic mentioned FIRST gets +1, because people state their
    main subject first ("Irrigation advice: tomatoes in sandy soil" is about irrigation)."""
    hits = {}
    for topic, rx in _COMPILED.items():
        found = list(rx.finditer(text))
        if found:
            hits[topic] = (len(found), found[0].start())
    if not hits:
        return "other"
    earliest = min(pos for _, pos in hits.values())
    scores = {t: n + (1 if pos == earliest else 0) for t, (n, pos) in hits.items()}
    return max(scores, key=scores.get)      # ties: the topic defined first in _PATTERNS wins


async def classify(text: str) -> str:
    if config.LLM_CLASSIFY:
        try:
            # Own small semaphore: tagging must never steal capacity from real answers.
            async with _sem:
                topic = await asyncio.wait_for(llm_client.classify_topic(text, TOPICS),
                                               config.CLASSIFY_TIMEOUT_S)
            if topic in TOPICS:
                return topic
            log.info("LLM returned an unknown topic %r, using keywords", topic)
        except Exception as exc:  # noqa: BLE001 - any failure -> keyword fallback
            log.info("LLM topic tagging failed (%s), using keywords", exc)
    return keyword_topic(text)
