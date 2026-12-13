import { NavLink, Link, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  ChartNoAxesCombined,
  Users,
  CalendarCheck,
  Clock,
  CalendarDays,
  Wallet,
  Banknote,
  HandCoins,
  Boxes,
  SquareCheck,
  Contact,
  UserPlus,
  Building2,
  FileText,
  Receipt,
  Repeat,
  CreditCard,
  Percent,
  Settings,
  ShieldCheck,
  History,
  Hexagon,
  PanelLeftClose,
  LogOut,
  Circle,
} from "lucide-react";
const Icons = {
  LayoutDashboard,
  ChartNoAxesCombined,
  Users,
  CalendarCheck,
  Clock,
  CalendarDays,
  Wallet,
  Banknote,
  HandCoins,
  Boxes,
  SquareCheck,
  Contact,
  UserPlus,
  Building2,
  FileText,
  Receipt,
  Repeat,
  CreditCard,
  Percent,
  Settings,
  ShieldCheck,
  History,
  Hexagon,
  PanelLeftClose,
  LogOut,
  Circle,
};
import { navigation } from "../data/navigation";
import { useErp } from "../context/ErpAuthContext";
import { logout } from "../../services/auth";
export default function ErpSidebar({ onClose }) {
  const { can, user, data } = useErp(),
    navigate = useNavigate();
  return (
    <>
      <Link className="erp-brand" to="/admin/erp" onClick={onClose}>
        <span className="erp-brand-mark">
          <Icons.Hexagon size={27} />
        </span>
        <span>
          {data.company.name}
          <small>ERP WORKSPACE</small>
        </span>
      </Link>
      <nav aria-label="ERP navigation">
        {navigation.map(([group, items]) => {
          const visible = items.filter(([key]) => can(key));
          return visible.length ? (
            <section key={group}>
              <p>{group}</p>
              {visible.map(([key, label, icon]) => {
                const Icon = Icons[icon] || Icons.Circle;
                return (
                  <NavLink
                    end
                    key={key}
                    to={"/admin/erp" + (key === "dashboard" ? "" : "/" + key)}
                    onClick={onClose}
                  >
                    <Icon size={18} />
                    {label}
                  </NavLink>
                );
              })}
            </section>
          ) : null;
        })}
        {user.role === "Admin" && (
          <Link to="/admin" onClick={onClose}>
            <Icons.PanelLeftClose size={18} />
            Back to admin
          </Link>
        )}
      </nav>
      <div className="erp-sidebar-user">
        <span className="erp-avatar">
          {user.name
            .split(" ")
            .map((x) => x[0])
            .slice(0, 2)
            .join("")}
        </span>
        <div>
          <strong>{user.name}</strong>
          <small>{user.role}</small>
        </div>
        <button
          aria-label="Log out"
          onClick={async () => {
            await logout();
            navigate("/admin/login");
          }}
        >
          <Icons.LogOut size={18} />
        </button>
      </div>
    </>
  );
}
