import plotly.express as px
import streamlit as st

import history
import theme

st.set_page_config(page_title="AgriLLM", page_icon="🌱", layout="centered",
                   initial_sidebar_state="auto")

theme.hero("Performance Dashboard",
           "For developers and evaluators: response times, errors and request history.")

theme.apply_theme()

# Green chart colors
px.defaults.color_discrete_sequence = theme.PALETTE
# ---------- Load the data ----------
df = history.load_history()

if df.empty:
    st.info("No data yet. Go to the **app** page and send some requests first.")
    st.stop()   # stops the page here, nothing below runs

df = df.reset_index(drop=True)
df["n"] = df.index + 1            # request number: 1, 2, 3...

# ---------- Sidebar filters ----------
with st.sidebar:
    st.header(":material/filter_alt: Filters")
    statuses = st.multiselect("Status", ["success", "error"], default=["success", "error"])
    all_modes = sorted(df["mode"].unique())
    modes = st.multiselect("Data source", all_modes, default=all_modes,
                           help="mock = simulated data, real = real backend")
    if st.button("Refresh data", icon=":material/refresh:"):
        st.rerun()
    if st.button("Clear history", icon=":material/delete:"):
        history.clear_history()
        st.rerun()

df = df[df["status"].isin(statuses) & df["mode"].isin(modes)]
if df.empty:
    st.warning("No requests match these filters.")
    st.stop()

success = df[df["status"] == "success"]
errors = df[df["status"] == "error"]

# ---------- KPI cards ----------
# Latency statistics use only successful requests: a timeout would distort them.
total = len(df)
success_rate = len(success) / total * 100
avg_ms = success["client_latency_ms"].mean() if not success.empty else 0
median_ms = success["client_latency_ms"].median() if not success.empty else 0
p95_ms = success["client_latency_ms"].quantile(0.95) if not success.empty else 0

k1, k2, k3, k4, k5 = st.columns(5)
k1.metric("Total requests", total)
k2.metric("Success rate", f"{success_rate:.1f} %")
k3.metric("Average latency", f"{avg_ms:.0f} ms")
k4.metric("Median latency", f"{median_ms:.0f} ms")
k5.metric("95th percentile", f"{p95_ms:.0f} ms",
          help="95% of successful requests were faster than this value.")

st.divider()

# ---------- Chart 1: latency over time ----------
st.subheader("Response time per request")
fig = px.line(df, x="n", y="client_latency_ms", markers=True,
              labels={"n": "Request number", "client_latency_ms": "Latency (ms)"})
if not errors.empty:
    fig.add_scatter(x=errors["n"], y=errors["client_latency_ms"], mode="markers",
                    marker=dict(color="red", size=12, symbol="x"), name="Errors")
theme.show(fig)

# ---------- Charts 2 and 3 side by side ----------
left, right = st.columns(2)

with left:
    st.subheader("Latency distribution")
    if success.empty:
        st.info("No successful requests yet.")
    else:
        fig = px.histogram(success, x="client_latency_ms", nbins=15,
                           labels={"client_latency_ms": "Latency (ms)"})
        fig.update_layout(yaxis_title="Number of requests")
        theme.show(fig)

with right:
    st.subheader("Errors by type")
    if errors.empty:
        st.success("No errors in the selected data.")
    else:
        counts = errors["error_code"].value_counts().reset_index()
        counts.columns = ["error_code", "count"]
        fig = px.bar(counts, x="error_code", y="count", color="error_code",
                     labels={"error_code": "Error code", "count": "Occurrences"})
        fig.update_layout(showlegend=False)
        theme.show(fig)

# ---------- Charts 4 and 5 side by side ----------
left, right = st.columns(2)

with left:
    st.subheader("Latency by max tokens")
    if success.empty:
        st.info("No successful requests yet.")
    else:
        tmp = success.copy()
        tmp["max_tokens"] = tmp["max_tokens"].astype(str)   # treat as categories
        fig = px.box(tmp, x="max_tokens", y="client_latency_ms",
                     labels={"max_tokens": "Max tokens", "client_latency_ms": "Latency (ms)"})
        theme.show(fig)

with right:
    st.subheader("Your side vs backend side")
    has_backend = success["backend_latency_ms"].notna().any() if not success.empty else False
    if not has_backend:
        st.info("The backend did not send `latency_ms` yet.")
    else:
        compare = success[["client_latency_ms", "backend_latency_ms"]].mean().reset_index()
        compare.columns = ["measure", "avg_ms"]
        compare["measure"] = compare["measure"].map(
            {"client_latency_ms": "Client (what the user waits)",
             "backend_latency_ms": "Backend (reported by API)"})
        fig = px.bar(compare, x="measure", y="avg_ms", color="measure",
                     labels={"measure": "", "avg_ms": "Average latency (ms)"})
        fig.update_layout(showlegend=False)
        theme.show(fig)

st.divider()

# ---------- Raw data ----------
with st.expander("Request history", icon=":material/history:", expanded=True):
    st.dataframe(df.drop(columns=["n"]), use_container_width=True, hide_index=True)
    st.download_button("Download CSV", icon=":material/download:", data=df.drop(columns=["n"]).to_csv(index=False),
                       file_name="history.csv", mime="text/csv")