import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "./AuthState";
import { useLabs } from "./LabsState";
import { AdminContext } from "./AdminState";
import {
  isAdmin,
  validateComputer,
  validateEquipment,
  validateRole,
  computerBody,
  equipmentBody,
} from "../utils/admin";
export function AdminProvider({ children }) {
  const { request, session, syncUser } = useAuth(),
    labs = useLabs();
  const { refresh: refreshLabs } = labs;
  const [equipment, setEquipment] = useState([]),
    [users, setUsers] = useState([]),
    [loading, setLoading] = useState(true),
    [refreshing, setRefreshing] = useState(false),
    [error, setError] = useState("");
  const sequence = useRef(0),
    pending = useRef(null);
  const refresh = useCallback(async () => {
    if (pending.current) return pending.current;
    const version = ++sequence.current;
    const task = (async () => {
      await Promise.resolve();
      if (version !== sequence.current) return;
      setRefreshing(true);
      setError("");
      try {
        const [items, people] = await Promise.all([
          request("/api/labs/equipment"),
          request("/api/users"),
          refreshLabs(),
          syncUser(),
        ]);
        if (version === sequence.current) {
          setEquipment(items);
          setUsers(people);
        }
      } catch (e) {
        if (version === sequence.current) setError(e.message);
      } finally {
        if (version === sequence.current) {
          setLoading(false);
          setRefreshing(false);
        }
        pending.current = null;
      }
    })();
    pending.current = task;
    return task;
  }, [request, refreshLabs, syncUser]);
  useEffect(() => {
    let disposed = false;
    const version = sequence;
    Promise.resolve().then(() => {
      if (!disposed) void refresh();
    });
    const timer = setInterval(() => {
      void refresh();
    }, 30000);
    return () => {
      disposed = true;
      version.current++;
      pending.current = null;
      clearInterval(timer);
    };
  }, [refresh]);
  async function ensureAdmin() {
    const user = await syncUser();
    if (!isAdmin(user))
      throw Object.assign(
        new Error("Acceso restringido. Esta acción requiere una cuenta ADMIN."),
        { status: 403 },
      );
    return user;
  }
  async function createComputer(values) {
    const message = validateComputer(values);
    if (message) throw new Error(message);
    await ensureAdmin();
    const result = await request("/api/labs/computers", {
      method: "POST",
      body: JSON.stringify(computerBody(values)),
    });
    await refreshLabs();
    return result;
  }
  async function createEquipment(values) {
    const message = validateEquipment(values);
    if (message) throw new Error(message);
    await ensureAdmin();
    const result = await request("/api/labs/equipment", {
      method: "POST",
      body: JSON.stringify(equipmentBody(values)),
    });
    setEquipment((items) => [...items, result]);
    return result;
  }
  async function changeRole(target, role) {
    const user = await ensureAdmin();
    const message = validateRole(user, target, role);
    if (message) throw new Error(message);
    const result = await request(
      `/api/users/${encodeURIComponent(target.id)}/role`,
      { method: "PATCH", body: JSON.stringify({ rol: role }) },
    );
    setUsers((items) =>
      items.map((item) => (item.id === target.id ? result.user : item)),
    );
    return result;
  }
  return (
    <AdminContext.Provider
      value={{
        computers: labs.computers,
        labs: [
          ...new Set([
            ...labs.labs,
            ...equipment.map((item) => item.laboratorio),
          ]),
        ],
        assignments: labs.assignments,
        equipment,
        users,
        loading: loading || labs.loading,
        refreshing: refreshing || labs.refreshing,
        error: error || labs.error,
        refresh,
        createComputer,
        createEquipment,
        changeRole,
        currentUser: session.user,
      }}
    >
      {children}
    </AdminContext.Provider>
  );
}
