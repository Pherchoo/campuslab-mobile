import test from "node:test";
import assert from "node:assert/strict";
import {
  isAdmin,
  validateComputer,
  validateEquipment,
  validateRole,
  computerBody,
  equipmentBody,
  matchesSearch,
} from "../src/utils/admin.js";
const pc = {
  numeroInventario: " PC-01 ",
  laboratorio: " Lab-A ",
  especificaciones: " Core i7 ",
  perifericosIncluidos: " Monitor, Teclado, , Mouse, ",
};
test("solo ADMIN activo puede acceder al panel", () => {
  assert.equal(isAdmin(null), false);
  assert.equal(isAdmin({ rol: "USER" }), false);
  assert.equal(isAdmin({ rol: "ADMIN", activo: false }), false);
  assert.equal(isAdmin({ rol: "ADMIN", activo: true }), true);
});
test("alta de PC valida los campos obligatorios y permite periféricos vacíos", () => {
  assert.equal(validateComputer(pc), "");
  for (const key of ["numeroInventario", "laboratorio", "especificaciones"])
    assert.ok(validateComputer({ ...pc, [key]: " " }));
  assert.equal(validateComputer({ ...pc, perifericosIncluidos: "" }), "");
});
test("payload de PC limpia comas y solo incluye campos del contrato", () => {
  assert.deepEqual(computerBody({ ...pc, rol: "ADMIN", id: 999 }), {
    numeroInventario: "PC-01",
    laboratorio: "Lab-A",
    especificaciones: "Core i7",
    perifericosIncluidos: ["Monitor", "Teclado", "Mouse"],
  });
  assert.deepEqual(
    computerBody({ ...pc, perifericosIncluidos: "" }).perifericosIncluidos,
    [],
  );
});
test("alta de periférico valida tipo, serie y laboratorio sin enviar estado arbitrario", () => {
  const item = {
    tipo: " Switch ",
    numeroSerie: " SERIE-01 ",
    laboratorio: " Redes ",
    estatus: "BAJA",
  };
  assert.equal(validateEquipment(item), "");
  for (const key of ["tipo", "numeroSerie", "laboratorio"])
    assert.ok(validateEquipment({ ...item, [key]: " " }));
  assert.deepEqual(equipmentBody(item), {
    tipo: "Switch",
    numeroSerie: "SERIE-01",
    laboratorio: "Redes",
  });
});
test("gestión de roles rechaza USER, cambio propio, mismo rol y roles inválidos", () => {
  const admin = { id: 1, rol: "ADMIN", activo: true },
    user = { id: 2, rol: "USER", activo: true };
  assert.equal(validateRole(admin, user, "ADMIN"), "");
  assert.ok(validateRole(user, admin, "USER"));
  assert.ok(validateRole(admin, admin, "USER"));
  assert.ok(validateRole(admin, user, "OWNER"));
  assert.ok(validateRole(admin, user, "USER"));
});
test("búsqueda de inventario y usuarios tolera campos vacíos y mayúsculas", () => {
  assert.equal(
    matchesSearch({ numeroSerie: "HDMI-01" }, " hdmi ", ["numeroSerie"]),
    true,
  );
  assert.equal(
    matchesSearch({ nombre: "Ana" }, "ANA", ["nombre", "email"]),
    true,
  );
  assert.equal(matchesSearch({}, "algo", ["nombre"]), false);
  assert.equal(matchesSearch({}, " ", ["nombre"]), true);
});
