# Shared look for all pages: agriculture theme.
# Text colors come from Streamlit (so dark and light mode both stay readable).
# Only greens and browns are fixed, because they work on both backgrounds.

import streamlit as st


GREEN = "#607747"        # buttons
GREEN_HOVER = "#6F8A53"
LEAF = "#7E9E5B"         # icons and logo
SOIL = "#765438"         # earth-brown accents
ON_GREEN = "#F5F0E6"     # text on green buttons (always cream)

CSS = f"""
<style>
.stAppDeployButton {{ display: none; }}
footer {{ visibility: hidden; }}

/* Space at the top so the logo is not hidden under Streamlit's top bar */
.block-container {{ max-width: 760px; padding-top: 4.5rem; }}

/* ---------- Brand ---------- */
/* Logo + name pinned inside the top bar, to the right of the sidebar arrow */
.brand-fixed {{ position: fixed; top: 0; left: 4.5rem; height: 3.75rem;
                display: flex; align-items: center; gap: 10px;
                font-weight: 700; font-size: 1.2rem;
                z-index: 1000000; pointer-events: none; }}

/* ---------- Greeting ---------- */
.greeting {{ text-align: center; margin-bottom: 1.8rem; }}
.greeting h1 {{ font-size: 40px !important; font-weight: 700 !important;
                margin: 0 !important; padding: 0 !important; }}
.greeting p {{ opacity: 0.7; font-size: 17.5px; margin: 0.6rem 0 0 0 !important; }}
.greeting .line {{ width: 44px; height: 3px; border-radius: 3px;
                   background: {SOIL}; margin: 1rem auto 0 auto; }}

/* ---------- Hero question input ---------- */
[data-testid="stChatInput"] {{
    background: rgba(128, 128, 128, 0.12);
    border: 1px solid rgba(128, 128, 128, 0.35);
    border-radius: 28px;
    padding: 0.7rem 0.6rem 0.7rem 0.9rem;
    box-shadow: 0 8px 28px rgba(0, 0, 0, 0.18);
}}
[data-testid="stChatInput"]:focus-within {{ border-color: {LEAF}; }}
[data-testid="stChatInput"] > div,
[data-testid="stChatInput"] textarea {{ background: transparent !important; }}
[data-testid="stChatInput"] textarea {{ font-size: 1.05rem; min-height: 52px; }}
[data-testid="stChatInputSubmitButton"] {{
    background: {GREEN} !important;
    color: {ON_GREEN} !important;
    border-radius: 999px !important;
    width: 42px; height: 42px;
}}
[data-testid="stChatInputSubmitButton"]:hover {{ background: {GREEN_HOVER} !important; }}

/* ---------- Section label ---------- */
.section-label {{ opacity: 0.65; font-size: 13px; font-weight: 600;
                  letter-spacing: 0.08em; text-transform: uppercase;
                  margin: 1.6rem 0 0.6rem 0; }}

/* ---------- Compact quick-action cards (they are buttons) ---------- */
.stButton > button {{
    border-radius: 14px;
    border: 1px solid rgba(128, 128, 128, 0.35);
    background: rgba(128, 128, 128, 0.12);
    text-align: left;
    justify-content: flex-start;
    padding: 0.7rem 0.9rem;
    min-height: 0;
    font-size: 13.5px;
    line-height: 1.35;
}}
.stButton > button p {{ text-align: left; font-size: 13.5px; font-weight: 400; margin: 0; }}
.stButton > button strong {{ font-size: 16px; font-weight: 600; }}
.stButton > button [data-testid="stIconMaterial"] {{ color: {LEAF}; }}
.stButton > button:hover {{ border-color: {SOIL}; background: rgba(128, 128, 128, 0.20); }}

/* ---------- GREEN primary buttons (Get answer, etc.) ---------- */
button[data-testid="stBaseButton-primary"],
button[data-testid="stBaseButton-primaryFormSubmit"],
.stButton > button[kind="primary"],
.stFormSubmitButton > button[kind="primary"] {{
    background: {GREEN} !important;
    border: 1px solid {GREEN} !important;
    color: {ON_GREEN} !important;
    border-radius: 999px !important;
    justify-content: center;
    text-align: center;
}}
button[data-testid="stBaseButton-primary"] p,
button[data-testid="stBaseButton-primaryFormSubmit"] p,
.stFormSubmitButton > button[kind="primary"] p {{
    color: {ON_GREEN} !important;
    text-align: center;
}}
button[data-testid="stBaseButton-primary"]:hover,
button[data-testid="stBaseButton-primaryFormSubmit"]:hover,
.stFormSubmitButton > button[kind="primary"]:hover {{
    background: {GREEN_HOVER} !important;
    border-color: {GREEN_HOVER} !important;
}}

/* Other rounded buttons */
.stDownloadButton > button, .stFormSubmitButton > button {{
    border-radius: 999px;
    border: 1px solid rgba(128, 128, 128, 0.35);
}}

/* ---------- Containers, bubbles, forms ---------- */
[data-testid="stChatMessage"] {{ background: rgba(128, 128, 128, 0.10);
                                 border: 1px solid rgba(128, 128, 128, 0.30);
                                 border-radius: 16px; }}
[data-testid="stForm"] {{ border: 1px solid rgba(128, 128, 128, 0.35);
                          border-radius: 16px; background: rgba(128, 128, 128, 0.07); }}
[data-testid="stExpander"] {{ border: 1px solid rgba(128, 128, 128, 0.30);
                              border-radius: 14px; }}

                              
/* ---------- Dashboard ---------- */
.hero {{ background: rgba(128, 128, 128, 0.10);
         border: 1px solid rgba(128, 128, 128, 0.30);
         border-left: 5px solid {SOIL}; border-radius: 14px;
         padding: 1.4rem 1.6rem; margin-bottom: 1.4rem; }}
.hero h1 {{ font-size: 2rem !important; margin: 0 !important; padding: 0 !important; }}
.hero p {{ opacity: 0.75; margin: 0.4rem 0 0 0 !important; font-size: 1.05rem; }}
[data-testid="stMetric"] {{ background: rgba(128, 128, 128, 0.10);
                            border: 1px solid rgba(128, 128, 128, 0.30);
                            border-left: 4px solid {GREEN}; border-radius: 12px;
                            padding: 14px 16px; }}

/* ---------- Status pills ---------- */
.pill {{ display: inline-block; padding: 4px 12px; border-radius: 999px;
         font-size: 0.85rem; font-weight: 600; margin-bottom: 0.5rem;
         border: 1px solid transparent; }}
.pill-green {{ background: rgba(96, 119, 71, 0.30); border-color: {LEAF}; }}
.pill-red   {{ background: rgba(200, 80, 60, 0.22); border-color: #C8503C; }}
.pill-grey  {{ background: rgba(128, 128, 128, 0.18); border-color: rgba(128, 128, 128, 0.50); }}
.pill-amber {{ background: rgba(118, 84, 56, 0.30); border-color: {SOIL}; }}

/* ---------- Turn Streamlit's red accent into green ---------- */
/* hue-rotate shifts red to green; saturate/brightness make it a calmer forest green */
[data-testid="stSlider"],
[data-baseweb="tag"],
[data-testid="stCheckbox"],
[data-testid="stRadio"],
[data-testid="stToggle"] {{
    filter: hue-rotate(125deg) saturate(0.55) brightness(0.95);
}}

/* Keep the text inside the tags cream and readable */
[data-baseweb="tag"] span {{ color: {ON_GREEN} !important; }}
</style>
"""

# Chart colors for the dashboard (readable on white and on black)
PALETTE = ["#6F9A4A", "#B66A43", "#607747", "#C9A227", "#8C5A3C"]

# Simple leaf logo: green leaf + small brown roots
LOGO_SVG = f"""
<svg width="30" height="30" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
  <path d="M16 20 C6 18 5 8 5 5 C14 5 21 8 21 15 C21 17 19 19 16 20 Z" fill="{LEAF}"/>
  <path d="M16 20 C16 14 14 11 10 8" stroke="rgba(0,0,0,0.35)" stroke-width="1.4"
        stroke-linecap="round"/>
  <path d="M16 20 L16 27 M16 24 L12 28 M16 24 L20 28" stroke="{SOIL}" stroke-width="2"
        stroke-linecap="round"/>
</svg>
"""
# Chart icon for the Dashboard banner (same green as the other icons)
CHART_SVG = (
    '<svg width="30" height="30" viewBox="0 0 24 24" fill="none" '
    'xmlns="http://www.w3.org/2000/svg" style="vertical-align:-5px;margin-right:10px">'
    f'<path d="M4 20V10M10 20V4M16 20V13M22 20H2" stroke="{LEAF}" stroke-width="2.2" '
    'stroke-linecap="round"/></svg>'
)

def apply_theme():
    """Call once at the top of every page. Also puts the logo in the top bar."""
    st.markdown(CSS, unsafe_allow_html=True)
    st.markdown(f'<div class="brand-fixed">{LOGO_SVG}<span>AgriLLM</span></div>',
                unsafe_allow_html=True)


def greeting(title, subtitle, landing=True):
    """Big centered title. On the landing page it sits a bit lower."""
    top = "5vh" if landing else "1vh"
    st.markdown(
        f'<div class="greeting" style="margin-top:{top}"><h1>{title}</h1>'
        f'<p>{subtitle}</p><div class="line"></div></div>',
        unsafe_allow_html=True,
    )


def section_label(text):
    st.markdown(f'<div class="section-label">{text}</div>', unsafe_allow_html=True)


def hero(title, subtitle):
    st.markdown(f'<div class="hero"><h1>{CHART_SVG}{title}</h1><p>{subtitle}</p></div>',
                unsafe_allow_html=True)

def pill(text, kind):
    """kind = green | red | grey | amber."""
    st.markdown(f'<span class="pill pill-{kind}">{text}</span>', unsafe_allow_html=True)


def show(fig):
    """Display a Plotly chart (Streamlit adapts it to the current theme)."""
    fig.update_layout(margin=dict(l=10, r=10, t=30, b=10))
    st.plotly_chart(fig, use_container_width=True)
