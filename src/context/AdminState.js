import { createContext, useContext } from "react";
export const AdminContext = createContext(/** @type {any} */ (null));
export const useAdmin = () => useContext(AdminContext);
