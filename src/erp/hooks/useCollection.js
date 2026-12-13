import { useErp } from "../context/ErpAuthContext";
export function useCollection(name) {
  const { data } = useErp();
  return data[name] || [];
}
