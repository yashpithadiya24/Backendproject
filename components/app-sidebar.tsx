"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

type NavItem = {
  href: string;
  label: string;
};

const primaryLinks: NavItem[] = [
  { href: "/", label: "Overview" },
  { href: "/login", label: "Login" },
];

const masterLinks: NavItem[] = [
  { href: "/master/statuses", label: "Status Master" },
  { href: "/master/departments", label: "Department Master" },
  { href: "/master/department-persons", label: "Department Person Master" },
  { href: "/master/service-types", label: "Service Type Master" },
  { href: "/master/request-types", label: "Request Type Master" },
  {
    href: "/master/request-type-person-mapping",
    label: "Request Type Person Mapping",
  },
];

function isActive(pathname: string, href: string): boolean {
  if (href === "/") {
    return pathname === "/";
  }

  return pathname === href || pathname.startsWith(`${href}/`);
}

function NavGroup({ title, items }: { title: string; items: NavItem[] }) {
  const pathname = usePathname();

  return (
    <section className="nav-group">
      <h2>{title}</h2>
      <nav className="sidebar-nav">
        {items.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={isActive(pathname, item.href) ? "nav-link active" : "nav-link"}
          >
            {item.label}
          </Link>
        ))}
      </nav>
    </section>
  );
}

export default function AppSidebar() {
  return (
    <aside className="sidebar">
      <div className="brand">
        <p className="brand-kicker">Operations Suite</p>
        <h1>Service Desk Pro</h1>
        <p className="muted">Professional workflow for requestors, HODs, and technicians.</p>
      </div>

      <NavGroup title="General" items={primaryLinks} />
      <NavGroup title="Masters" items={masterLinks} />
    </aside>
  );
}
