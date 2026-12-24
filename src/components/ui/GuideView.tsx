import { PLANNED_EXTENSIONS } from '../../services/extensions';

export function GuideView() {
  return (
    <div className="pointer-events-auto fixed inset-0 top-14 z-20 flex justify-center overflow-hidden bg-[#040711]/94">
      <div className="space-scroll h-full w-full max-w-[820px] overflow-y-auto px-6 py-10">
        <div className="border-b border-slate-600/25 pb-6">
          <h1 className="font-display text-2xl font-semibold text-white">
            Setup &amp; Architecture Guide
          </h1>
          <p className="mt-1 text-sm text-[#9fb0c9]">
            Built to run locally on Kali Linux with zero paid APIs, no mandatory backend, and smooth performance on integrated Intel graphics.
          </p>
        </div>

        <section className="space-y-8 py-8 text-sm leading-relaxed text-[#cbd5e1]">
          <div>
            <h2 className="font-display text-base font-semibold text-white">
              Running Locally on Kali Linux
            </h2>
            <p className="mt-2 text-xs text-[#9fb0c9]">
              Ensure Node.js 20+ and npm are installed, then run:
            </p>
            <pre className="font-mono-tabular mt-3 overflow-x-auto rounded-md border border-slate-700/45 bg-[#081022] p-4 text-xs text-[#e6edf7]">
{`npm install
npm run dev

# Production static build (serve locally with no backend)
npm run build
npm run preview`}
            </pre>
            <p className="mt-2.5 text-xs text-[#9fb0c9]">
              All planet textures, ring maps, starfield sprites, and shaders are generated procedurally in memory — the app works fully offline without downloading external assets.
            </p>
          </div>

          <div className="border-t border-slate-700/35 pt-6">
            <h2 className="font-display text-base font-semibold text-white">
              Universe Controls &amp; Shortcuts
            </h2>
            <dl className="mt-3 divide-y divide-slate-700/30 text-xs">
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-[#9fb0c9]">Rotate / Zoom / Pan</dt>
                <dd className="text-[#e6edf7]">Left-drag · Scroll wheel · Right-drag</dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-[#9fb0c9]">Inspect Planet</dt>
                <dd className="text-[#e6edf7]">Click any planet or orbital ring</dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-[#9fb0c9]">Return Home</dt>
                <dd className="font-mono-tabular text-[#e6edf7]">R</dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-[#9fb0c9]">Pause / Resume Orbits</dt>
                <dd className="font-mono-tabular text-[#e6edf7]">Space</dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-[#9fb0c9]">Hide / Show Control Dock</dt>
                <dd className="font-mono-tabular text-[#e6edf7]">H</dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-[#9fb0c9]">Close Active Panel or Modal</dt>
                <dd className="font-mono-tabular text-[#e6edf7]">Esc</dd>
              </div>
            </dl>
          </div>

          <div className="border-t border-slate-700/35 pt-6">
            <h2 className="font-display text-base font-semibold text-white">
              Graphics Optimization for Integrated Intel GPUs
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-[#9fb0c9]">
              Instead of expensive multi-pass bloom post-processing, DIGITAL DNA renders solar coronas and planetary atmospheres with lightweight single-pass GLSL Fresnel shaders, clamps device pixel ratio cleanly, pools starfield geometry into single draw calls, detects software rasterizers automatically, and avoids GPU-heavy CSS blur over the WebGL canvas.
            </p>
          </div>

          <div className="border-t border-slate-700/35 pt-6">
            <h2 className="font-display text-base font-semibold text-white">
              Planned Extension Architecture
            </h2>
            <p className="mt-2 text-xs text-[#9fb0c9]">
              Typed adapter contracts live in <code className="font-mono-tabular text-[#e6edf7]">src/services/extensions.ts</code> so future capabilities can plug in cleanly without changing core local storage:
            </p>
            <ul className="mt-4 divide-y divide-slate-700/30">
              {PLANNED_EXTENSIONS.map((ext) => (
                <li key={ext.interfaceName} className="py-3">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <span className="text-sm font-medium text-white">{ext.title}</span>
                    <code className="font-mono-tabular text-[11px] text-[#7dd3fc]">
                      {ext.interfaceName}
                    </code>
                  </div>
                  <p className="mt-1 text-xs text-[#9fb0c9]">{ext.summary}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </div>
    </div>
  );
}
