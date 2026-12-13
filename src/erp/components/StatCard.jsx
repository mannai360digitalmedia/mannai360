import { motion, useReducedMotion } from "framer-motion";
export default function StatCard({ label, value, note, icon: Icon }) {
  const reduce = useReducedMotion();
  return (
    <motion.article whileHover={reduce ? {} : { y: -3 }} className="erp-stat">
      <div className="erp-stat-top">
        <span>{label}</span>
        {Icon && <Icon size={18} />}
      </div>
      <strong>{value}</strong>
      {note && <small>{note}</small>}
    </motion.article>
  );
}
