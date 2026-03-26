import "./src/styles/globals.css"

const Popup = () => {
  const openWorkspace = async () => {
    const [tab] = await chrome.tabs.query({
      active: true,
      currentWindow: true
    })

    if (tab?.windowId && chrome.sidePanel?.open) {
      await chrome.sidePanel.open({
        windowId: tab.windowId
      })
    }

    window.close()
  }

  return (
    <main className="min-h-[320px] min-w-[360px] p-4 text-ink">
      <section className="panel relative overflow-hidden p-5">
        <div className="absolute inset-x-6 top-0 h-20 rounded-b-full bg-gradient-to-b from-ember/15 to-transparent blur-2xl" />

        <div className="relative">
          <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-ember">
            Resume Builder
          </p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight">
            Open Side Workspace
          </h1>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            Use the persistent side panel for the full workflow so your
            analysis and generated drafts stay available while you browse job
            pages.
          </p>

          <button
            className="button-primary mt-5 w-full"
            onClick={() => void openWorkspace()}
            type="button">
            Open Resume Workspace
          </button>

          <p className="mt-4 text-xs uppercase tracking-[0.16em] text-slate-400">
            Tip: keep the side panel open while you switch between job pages.
          </p>
        </div>
      </section>
    </main>
  )
}

export default Popup
