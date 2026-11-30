export function isAdmin(user) {
  return user?.rol === "ADMIN" && user?.activo !== false;
}
export function validateComputer(values) {
  if (!values.numeroInventario.trim())
    return "Escribe el número de inventario.";
  if (!values.laboratorio.trim()) return "Escribe el laboratorio.";
  if (!values.especificaciones.trim())
    return "Escribe las especificaciones de la computadora.";
  return "";
}
export function validateEquipment(values) {
  if (!values.tipo.trim()) return "Selecciona el tipo de equipo.";
  if (!values.numeroSerie.trim()) return "Escribe el número de serie.";
  if (!values.laboratorio.trim()) return "Escribe el laboratorio.";
  return "";
}
export function computerBody(values) {
  return {
    numeroInventario: values.numeroInventario.trim(),
    laboratorio: values.laboratorio.trim(),
    especificaciones: values.especificaciones.trim(),
    perifericosIncluidos: values.perifericosIncluidos
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean),
  };
}
export function equipmentBody(values) {
  return {
    tipo: values.tipo.trim(),
    numeroSerie: values.numeroSerie.trim(),
    laboratorio: values.laboratorio.trim(),
  };
}
export function validateRole(currentUser, target, role) {
  if (!isAdmin(currentUser))
    return "Acceso restringido. Esta acción requiere una cuenta ADMIN.";
  if (target.id === currentUser.id) return "No puedes cambiar tu propio rol.";
  if (!["USER", "ADMIN"].includes(role)) return "Selecciona un rol válido.";
  if (target.rol === role) return "Selecciona un rol diferente al actual.";
  return "";
}
export function matchesSearch(item, query, keys) {
  const term = query.trim().toLocaleLowerCase("es");
  return (
    !term ||
    keys.some((key) =>
      String(item[key] ?? "")
        .toLocaleLowerCase("es")
        .includes(term),
    )
  );
}
