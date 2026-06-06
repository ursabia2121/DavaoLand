import { AdminPageShell } from "./AdminLayout";

const settingsGroups = [
  {
    title: "Access Control",
    description: "Manage who can enter the admin area and what permissions they have.",
    items: ["Role assignments", "Admin approvals", "Two-factor authentication"]
  },
  {
    title: "Property Workflow",
    description: "Control how listings and inquiries are reviewed before publication.",
    items: ["Listing approval queue", "Lead routing rules", "Notification preferences"]
  },
  {
    title: "System Preferences",
    description: "Configure platform behavior for the whole admin workspace.",
    items: ["Theme and branding", "Regional formatting", "Backup reminders"]
  }
];

export function Settings() {
  return (
    <AdminPageShell title="Settings">
      <section className="mt-6 grid gap-4 sm:mt-7 lg:grid-cols-3 lg:gap-5">
        {settingsGroups.map((group) => (
          <article key={group.title} className="rounded-2xl border border-slate-200 bg-slate-50 p-4 shadow-sm sm:rounded-3xl sm:p-5 lg:p-6">
            <div className="grid h-12 w-12 place-items-center rounded-2xl bg-white text-[#0f4c81] shadow-sm">
              <GearIcon />
            </div>
            <h2 className="mt-4 text-lg font-semibold text-slate-900 sm:text-xl">{group.title}</h2>
            <p className="mt-2 text-sm leading-6 text-slate-500">{group.description}</p>
            <ul className="mt-4 space-y-2 text-sm text-slate-700">
              {group.items.map((item) => (
                <li key={item} className="rounded-xl bg-white px-4 py-3 ring-1 ring-slate-200">
                  {item}
                </li>
              ))}
            </ul>
          </article>
        ))}
      </section>
    </AdminPageShell>
  );
}

function GearIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" aria-hidden="true">
      <path
        d="M12 8.75a3.25 3.25 0 1 0 0 6.5 3.25 3.25 0 0 0 0-6.5Zm8 3.25-1.77-.58a6.74 6.74 0 0 0-.55-1.32l.83-1.67-1.76-1.76-1.67.83c-.42-.22-.86-.4-1.32-.55L13 3h-2l-.58 1.77c-.46.15-.9.33-1.32.55l-1.67-.83-1.76 1.76.83 1.67c-.22.42-.4.86-.55 1.32L4 12v2l1.77.58c.15.46.33.9.55 1.32l-.83 1.67 1.76 1.76 1.67-.83c.42.22.86.4 1.32.55L11 21h2l.58-1.77c.46-.15.9-.33 1.32-.55l1.67.83 1.76-1.76-.83-1.67c.22-.42.4-.86.55-1.32L20 14v-2Z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
    </svg>
  );
}
