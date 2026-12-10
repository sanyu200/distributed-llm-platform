import streamlit as st

import api_client
import chat_store
import config
import history
import theme

st.set_page_config(page_title="AgriLLM", page_icon="🌱", layout="centered",
                   initial_sidebar_state="auto")
theme.apply_theme()

# ---------- Quick actions ----------
# icon = Streamlit's built-in monochrome icon | template = prompt sent to the LLM
ACTIONS = [
    {
        "title": "Help me grow", "desc": "Crop growing advice", "icon": ":material/eco:",
        "ask": "Which crop do you want to grow?",
        "placeholder": "e.g. tomatoes, wheat, potatoes...", "big": False,
        "template": ("Give me practical advice for growing {text} and improving yields. "
                     "Cover soil, watering, spacing and common mistakes."),
    },
    {
        "title": "Learn about farming", "desc": "Agricultural knowledge", "icon": ":material/menu_book:",
        "ask": "What would you like to learn about?",
        "placeholder": "e.g. crop rotation, composting, nitrogen fertilizers...", "big": False,
        "template": ("Explain {text} in simple terms for a beginner in agriculture. "
                     "Include key techniques and practical examples."),
    },
    {
        "title": "Summarize a report", "desc": "Understand documents", "icon": ":material/description:",
        "ask": "Paste the report text here",
        "placeholder": "Paste the content of your report...", "big": True,
        "template": ("Summarize the following farm report in simple language. "
                     "Give the 5 key points and any recommended actions:\n\n{text}"),
    },
    {
        "title": "Irrigation advice", "desc": "Water and soil moisture", "icon": ":material/water_drop:",
        "ask": "Describe your crop and situation",
        "placeholder": "e.g. tomatoes in sandy soil, moisture around 18%, hot weather...", "big": False,
        "template": ("Give irrigation advice for this situation: {text}. "
                     "Cover watering frequency, soil moisture management and signs of "
                     "over-watering or under-watering."),
    },
]

# ---------- Friendly messages for each error code ----------
ERROR_HINTS = {
    "INVALID_PROMPT": "Please write a question first.",
    "LLM_UNAVAILABLE": "The assistant is temporarily unavailable. Please try again in a few moments.",
    "TIMEOUT": "The answer took too long. Try a shorter question or a shorter answer length.",
    "CLIENT_TIMEOUT": "The service is slow right now. Please try again shortly.",
    "BACKEND_UNREACHABLE": "We can't reach the service right now. Please try again later.",
}

# ---------- Session state ----------
for key in ("last_result", "last_question", "health", "active_action", "current_chat"):
    if key not in st.session_state:
        st.session_state[key] = None


# ---------- Button actions ----------
def open_action(index):
    st.session_state.active_action = index


def new_chat():
    """Back to the landing page."""
    for key in ("last_result", "last_question", "current_chat", "active_action"):
        st.session_state[key] = None


def open_chat(chat_id):
    """Show a saved question and answer again."""
    chat = chat_store.get_chat(chat_id)
    if chat is None:
        return
    st.session_state.last_result = {"ok": True, "text": chat["answer"], "error_code": None}
    st.session_state.last_question = chat["question"]
    st.session_state.current_chat = chat_id
    st.session_state.active_action = None


def clear_all_chats():
    chat_store.clear_chats()
    new_chat()


# ---------- Sidebar ----------
with st.sidebar:
    st.button("New question", key="new_chat", icon=":material/add:",
              on_click=new_chat, use_container_width=True)

    theme.section_label("Recent questions")
    saved = chat_store.load_chats()
    if not saved:
        st.caption("Your questions will appear here.")
    for chat in reversed(saved[-15:]):                  # newest first, max 15 shown
        is_active = chat["id"] == st.session_state.current_chat
        prefix = "hist_active_" if is_active else "hist_"
        st.button(chat["title"], key=f"{prefix}{chat['id']}",
                  icon=":material/chat_bubble_outline:",
                  on_click=open_chat, args=(chat["id"],), use_container_width=True)
    if saved:
        st.button("Clear recent questions", key="clear_chats", icon=":material/delete:",
                  on_click=clear_all_chats, use_container_width=True)

    st.divider()
    st.markdown("**Service status**")
    health = st.session_state.health
    if health is None:
        theme.pill("Not checked yet", "grey")
    elif health:
        theme.pill("● Service available", "green")
    else:
        theme.pill("● Service unavailable", "red")

    if config.USE_MOCK:
        theme.pill("Demo mode", "amber")

    if st.button("Check status", use_container_width=True):
        st.session_state.health = api_client.check_health()
        st.rerun()

    st.divider()
    with st.expander("Advanced options"):
        max_tokens = st.slider("Answer length (max tokens)", 32, 1024, 256, step=32,
                               help="Maximum length of the answer.")
        temperature = st.slider("Creativity (temperature)", 0.0, 1.5, 0.7, step=0.1,
                                help="Low = precise and predictable. High = more creative.")

# ---------- Greeting ----------
landing = st.session_state.last_result is None
theme.greeting("What’s growing on your mind?",
               "Ask me anything about farming, plants, and soil.",
               landing)

# ---------- Question input ----------
with st.container():
    typed = st.chat_input("Ask anything about farming, plants, and soil...")

question = typed      # text sent to the LLM
display = typed       # text shown in the chat bubble


# ---------- Quick actions (compact, whole card is the button) ----------
def render_actions():
    theme.section_label("Explore AgriLLM")
    for row in (ACTIONS[:2], ACTIONS[2:]):
        cols = st.columns(2)
        for col, action in zip(cols, row):
            index = ACTIONS.index(action)
            col.button(f"**{action['title']}**  \n{action['desc']}",
                       key=f"act_{index}", icon=action["icon"],
                       on_click=open_action, args=(index,), use_container_width=True)


# After an answer, the conversation comes first and the actions go in an expander
result = st.session_state.last_result
if result is not None:
    st.write("")
    with st.chat_message("user", avatar=":material/person:"):
        st.write(st.session_state.last_question)

    if result["ok"]:
        with st.chat_message("assistant", avatar=":material/eco:"):
            st.write(result["text"])
            if config.USE_MOCK:
                st.caption("Simulated answer (demo mode).")
        st.download_button("Save this answer", data=result["text"],
                           file_name="agrillm_answer.txt", icon=":material/download:")
    else:
        code = result["error_code"]
        st.error("We couldn't get an answer this time.")
        st.info(ERROR_HINTS.get(code, "Something went wrong. Please try again."))
        st.caption(f"Reference: {code}")

    with st.expander("Quick actions"):
        render_actions()
else:
    render_actions()

# ---------- Form of the selected action ----------
active = st.session_state.active_action
if active is not None:
    action = ACTIONS[active]
    with st.form("action_form", clear_on_submit=True):
        st.markdown(f"#### {action['title']}")
        if action["big"]:
            text = st.text_area(action["ask"], height=220, placeholder=action["placeholder"])
        else:
            text = st.text_input(action["ask"], placeholder=action["placeholder"])
        c1, c2 = st.columns(2)
        go = c1.form_submit_button("Get answer", type="primary", use_container_width=True)
        cancel = c2.form_submit_button("Cancel", use_container_width=True)

    if cancel:
        st.session_state.active_action = None
        st.rerun()
    if go:
        if not text.strip():
            st.warning("Please fill in the field first.")
        else:
            question = action["template"].format(text=text.strip())
            short = text.strip()[:150] + ("..." if len(text.strip()) > 150 else "")
            display = f"{action['title']}: {short}"
            st.session_state.active_action = None

# ---------- Send the question ----------
if question:
    with st.spinner("Analyzing your question..."):
        api_result = api_client.generate_text(
            question, max_tokens=max_tokens, temperature=temperature
        )
    st.session_state.last_result = api_result
    st.session_state.last_question = display
    st.session_state.current_chat = None

    # Technical record for the Dashboard (not shown to the user)
    history.add_record(api_result, question, max_tokens, temperature)

    # Saved for the user's "Recent questions" list (successful answers only)
    if api_result["ok"]:
        st.session_state.current_chat = chat_store.add_chat(display, api_result["text"])
    st.rerun()