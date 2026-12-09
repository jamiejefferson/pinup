import { redirect } from 'next/navigation';
import { getAdminSession } from '@/lib/auth';
import { AdminHeader } from '@/components/admin-header';
import { CopyButton } from './copy-button';

// Force dynamic rendering
export const dynamic = 'force-dynamic';

export default async function GuidePage() {
  const session = await getAdminSession();

  if (!session) {
    redirect('/admin/login');
  }

  const cursorPrompt = `I need to prepare my prototype for upload to PinUp. Please help me:

1. **Check the build configuration:**
   - If this is a Vite/React/Vue project, update vite.config.js to use relative base path:
     \`\`\`js
     export default defineConfig({
       base: './',
     })
     \`\`\`
   - If using React Router, switch from BrowserRouter to HashRouter

2. **Verify asset paths:**
   - Ensure all CSS/JS/image references use relative paths (./assets/ not /assets/)
   - Check for any hardcoded absolute URLs

3. **Build and package:**
   - Run the build command (npm run build)
   - Create a ZIP file of the dist/build folder contents
   - Make sure index.html is at the root of the ZIP

4. **Validate the ZIP:**
   - Confirm index.html exists at root level
   - Check that all assets are included
   - Verify the ZIP is under 50MB

Please analyze my project and make the necessary changes, then create the ZIP file for me.`;

  const steps = [
    {
      title: 'Create a project',
      body: (
        <>
          From your dashboard, click &quot;+ New Project&quot;. Give it a name and set a client password 
          that you&apos;ll share with reviewers.
        </>
      ),
    },
    {
      title: 'Upload your prototype',
      body: (
        <>
          Prepare your prototype as a ZIP file (see below), then upload it from the project page. 
          The ZIP must contain an <code className="t-mono bg-zone rounded-[6px] px-1 py-0.5 text-ink">index.html</code> at the root.
        </>
      ),
    },
    {
      title: 'Share with clients',
      body: (
        <>
          Send your client the project URL and password. They&apos;ll enter their name to start reviewing. 
          You can view the project directly from your dashboard without needing to log in again.
        </>
      ),
    },
    {
      title: 'Collect & export feedback',
      body: (
        <>
          Review comments in the side panel. When ready, use the Export button to copy all feedback 
          as markdown — perfect for pasting into Cursor or Claude Code.
        </>
      ),
    },
  ];

  return (
    <div className="min-h-screen">
      <AdminHeader name={session.name} isSuperAdmin={session.isSuperAdmin} active="guide" />

      <main className="app-main">
        <div>
          <h1 className="t-title">Getting started guide</h1>
          <p className="t-secondary mt-2">Everything you need to know about PinUp</p>
        </div>

        <section>
          <h2 className="t-section mb-4">What is PinUp?</h2>
          <p className="t-body text-body max-w-[760px]">
            PinUp is a prototype review platform that lets your clients leave contextual feedback 
            directly on your design prototypes. Comments are pinned to specific elements, capturing 
            CSS selectors and viewport information — making feedback actionable for developers.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6">
            <div className="card">
              <h3 className="t-body font-semibold mb-1">Pin comments</h3>
              <p className="t-secondary">
                Click any element to leave feedback pinned to that exact spot
              </p>
            </div>
            <div className="card">
              <h3 className="t-body font-semibold mb-1">Export for dev</h3>
              <p className="t-secondary">
                Export comments as markdown ready for Cursor or Claude Code
              </p>
            </div>
            <div className="card">
              <h3 className="t-body font-semibold mb-1">Version control</h3>
              <p className="t-secondary">
                Upload multiple versions and compare feedback across iterations
              </p>
            </div>
          </div>
        </section>

        <section>
          <h2 className="t-section mb-6">How to use PinUp</h2>
          <ol className="space-y-6 max-w-[760px]">
            {steps.map((step, i) => (
              <li key={step.title} className="flex gap-4">
                <span className="flex-none w-8 h-8 rounded-full bg-ink text-[var(--inverse)] flex items-center justify-center t-control font-semibold">
                  {i + 1}
                </span>
                <div>
                  <h3 className="t-body font-semibold mb-1">{step.title}</h3>
                  <p className="t-body text-body">{step.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section>
          <h2 className="t-section mb-4">Preparing your prototype</h2>
          <div className="space-y-4 max-w-[760px]">
            <p className="t-body text-body">
              For PinUp to display your prototype correctly, it needs to work when served from a subdirectory. 
              Here&apos;s what to check:
            </p>

            <div className="toolbar">
              <h3 className="t-kind mb-2">For Vite/React/Vue projects:</h3>
              <ul className="list-disc list-inside space-y-1 t-secondary">
                <li>Set <code className="t-mono bg-zone rounded-[6px] px-1 py-0.5 text-ink">base: &apos;./&apos;</code> in vite.config.js</li>
                <li>Use <code className="t-mono bg-zone rounded-[6px] px-1 py-0.5 text-ink">HashRouter</code> instead of BrowserRouter (React Router)</li>
                <li>Run <code className="t-mono bg-zone rounded-[6px] px-1 py-0.5 text-ink">npm run build</code> after changes</li>
                <li>ZIP the contents of the <code className="t-mono bg-zone rounded-[6px] px-1 py-0.5 text-ink">dist</code> folder</li>
              </ul>
            </div>

            <div className="toolbar">
              <h3 className="t-kind mb-2">For plain HTML:</h3>
              <ul className="list-disc list-inside space-y-1 t-secondary">
                <li>Use relative paths: <code className="t-mono bg-zone rounded-[6px] px-1 py-0.5 text-ink">./assets/</code> not <code className="t-mono bg-zone rounded-[6px] px-1 py-0.5 text-ink">/assets/</code></li>
                <li>ZIP your HTML file and all assets together</li>
                <li>Ensure <code className="t-mono bg-zone rounded-[6px] px-1 py-0.5 text-ink">index.html</code> is at the ZIP root</li>
              </ul>
            </div>

            <div className="toolbar">
              <h3 className="t-kind mb-2">ZIP requirements:</h3>
              <ul className="list-disc list-inside space-y-1 t-secondary">
                <li>Must contain <code className="t-mono bg-zone rounded-[6px] px-1 py-0.5 text-ink">index.html</code> at root level</li>
                <li>Maximum file size: 50MB</li>
                <li>Allowed: HTML, CSS, JS, images, fonts, audio, video</li>
              </ul>
            </div>
          </div>
        </section>

        <section>
          <h2 className="t-section mb-4">Prompt for Cursor / Claude Code</h2>
          <p className="t-body text-body mb-4 max-w-[760px]">
            Copy this prompt and paste it into Cursor or Claude Code when working on your prototype project. 
            It will help prepare your prototype for upload to PinUp.
          </p>

          <div className="relative">
            <pre className="bg-zone rounded-[12px] p-5 pr-28 t-mono leading-[20px] text-body overflow-x-auto whitespace-pre-wrap">
              {cursorPrompt}
            </pre>
            <CopyButton text={cursorPrompt} />
          </div>
        </section>

        <section className="card">
          <h2 className="t-section mb-3">Tips</h2>
          <ul className="space-y-2 t-body text-body list-disc list-inside">
            <li>Use version labels like &quot;V1 - Initial Concept&quot; or &quot;V2 - Post-Feedback&quot; to track iterations</li>
            <li>Comments panel closed = normal browsing. Panel open = comment mode with dots visible</li>
            <li>Export feedback as markdown and paste directly into your AI coding assistant</li>
            <li>Each version has its own comment thread — perfect for A/B comparisons</li>
          </ul>
        </section>
      </main>
    </div>
  );
}
