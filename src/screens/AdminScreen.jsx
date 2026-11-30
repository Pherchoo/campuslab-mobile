import { useState } from "react";
import {
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { useAdmin } from "../context/AdminState";
import { matchesSearch } from "../utils/admin";
import { dateTime, statuses } from "../utils/domain";
import { Button, C, Input, Loading, Notice, Txt, s } from "../components/ui";
import Workspace from "../components/Workspace";
import AdminEditor from "../components/AdminEditor";
import AssignmentModal from "../components/AssignmentModal";
export default function AdminScreen({ mode }) {
  const data = useAdmin(),
    [search, setSearch] = useState(""),
    [filter, setFilter] = useState("all"),
    [editing, setEditing] = useState(false),
    [target, setTarget] = useState(null),
    [selected, setSelected] = useState(null),
    [message, setMessage] = useState("");
  const equipment = mode === "equipment",
    users = mode === "users",
    assignments = mode === "assignments";
  const title = users
    ? "Usuarios y roles"
    : assignments
      ? "Monitor de asignaciones"
      : equipment
        ? "Equipo periférico"
        : "Computadoras";
  const description = users
    ? "Consulta las cuentas del equipo y administra sus permisos."
    : assignments
      ? "Consulta las estaciones en uso y libera equipos cuando sea necesario."
      : equipment
        ? "Registra y consulta los periféricos de los laboratorios."
        : "Administra el inventario de estaciones de trabajo.";
  const keys = users
    ? ["nombre", "matricula", "email"]
    : assignments
      ? ["pc", "usuario", "matricula", "materia"]
      : equipment
        ? ["tipo", "numeroSerie", "laboratorio"]
        : ["numeroInventario", "especificaciones", "laboratorio"];
  const rows = (
    users
      ? data.users
      : assignments
        ? data.assignments
        : equipment
          ? data.equipment
          : data.computers
  ).filter(
    (item) =>
      (filter === "all" || (users ? item.rol : item.laboratorio) === filter) &&
      matchesSearch(item, search, keys),
  );
  const choices = users ? ["USER", "ADMIN"] : data.labs;
  function line(label, value) {
    return (
      <View style={{ marginBottom: 14 }}>
        <Txt style={s.eyebrow}>{label}</Txt>
        <Txt style={{ lineHeight: 22 }}>{value || "—"}</Txt>
      </View>
    );
  }
  return (
    <Workspace>
      {data.loading ? (
        <Loading text="Consultando el panel administrativo…" />
      ) : (
        <FlatList
          data={rows}
          keyExtractor={(item) =>
            String(assignments ? item.assignmentId : item.id)
          }
          contentContainerStyle={s.page}
          refreshControl={
            <RefreshControl
              refreshing={data.refreshing}
              onRefresh={data.refresh}
              tintColor={C.blue}
              colors={[C.blue]}
            />
          }
          ListHeaderComponent={
            <>
              <View style={s.headerText}>
                <Txt accessibilityRole="header" style={s.title}>
                  {title}
                </Txt>
                <Txt style={[s.muted, { marginTop: 12 }]}>{description}</Txt>
              </View>
              <Notice message={data.error} onRetry={data.refresh} />
              <Notice message={message} success />
              {!users && !assignments && (
                <Button
                  label={
                    equipment ? "Registrar periférico" : "Registrar computadora"
                  }
                  icon="plus"
                  onPress={() => {
                    setMessage("");
                    setEditing(true);
                  }}
                  style={{ marginBottom: 24 }}
                />
              )}
              {assignments && (
                <Txt style={[s.muted, { fontSize: 12, marginBottom: 20 }]}>
                  Actualización automática cada 30 segundos.
                </Txt>
              )}
              <Input
                label={
                  users
                    ? "Buscar usuarios"
                    : assignments
                      ? "Buscar asignaciones"
                      : "Buscar en el inventario"
                }
                value={search}
                onChangeText={setSearch}
                placeholder={
                  users
                    ? "Nombre, matrícula o correo…"
                    : assignments
                      ? "PC, usuario o materia…"
                      : equipment
                        ? "Tipo o número de serie…"
                        : "Inventario o especificaciones…"
                }
              />
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 8 }}
                style={{ marginBottom: 18 }}
              >
                {["all", ...choices].map((value) => (
                  <Pressable
                    key={value}
                    accessibilityRole="button"
                    accessibilityState={{ selected: filter === value }}
                    onPress={() => setFilter(value)}
                    style={[
                      a.choice,
                      filter === value && {
                        backgroundColor: C.blue,
                        borderColor: C.blue,
                      },
                    ]}
                  >
                    <Txt
                      style={{
                        fontSize: 12,
                        color: filter === value ? "white" : C.blue,
                      }}
                    >
                      {value === "all" ? "Todos" : value}
                    </Txt>
                  </Pressable>
                ))}
              </ScrollView>
              <Button
                label={data.refreshing ? "Actualizando…" : "Actualizar"}
                secondary
                icon="refresh-cw"
                onPress={data.refresh}
                disabled={data.refreshing}
                style={{ marginBottom: 24 }}
              />
            </>
          }
          renderItem={({ item }) => (
            <View style={[s.panel, { marginBottom: 16 }]}>
              <View
                style={[
                  s.row,
                  { justifyContent: "space-between", marginBottom: 20 },
                ]}
              >
                <Txt
                  style={[
                    s.subtitle,
                    { fontSize: 18, flex: 1, lineHeight: 25 },
                  ]}
                >
                  {users
                    ? item.nombre
                    : assignments
                      ? item.pc
                      : equipment
                        ? item.tipo
                        : item.numeroInventario}
                </Txt>
                <Txt style={[s.chip, { color: C.blue }]}>
                  {users
                    ? item.rol
                    : assignments
                      ? "En uso"
                      : statuses[item.estatus] || item.estatus}
                </Txt>
              </View>
              {users ? (
                <>
                  {line("Correo electrónico", item.email)}
                  {line("Matrícula", item.matricula)}
                  {line("Estado", item.activo ? "Activo" : "Inactivo")}
                  <Button
                    label={
                      item.id === data.currentUser.id
                        ? "Tu cuenta"
                        : "Cambiar rol"
                    }
                    secondary
                    disabled={item.id === data.currentUser.id}
                    onPress={() => {
                      setMessage("");
                      setTarget(item);
                    }}
                  />
                </>
              ) : assignments ? (
                <>
                  {line("Laboratorio", item.laboratorio)}
                  {line("Usuario", `${item.usuario} · ${item.matricula}`)}
                  {line("Materia", `${item.materia} · ${item.horasUso} h`)}
                  {line("Inicio", dateTime(item.inicio))}
                  {line("Fin estimado", dateTime(item.finEstimado))}
                  <Button
                    label="Liberar equipo"
                    secondary
                    onPress={() => {
                      setMessage("");
                      setSelected(item);
                    }}
                  />
                </>
              ) : (
                <>
                  {line("Laboratorio", item.laboratorio)}
                  {equipment ? (
                    line("Número de serie", item.numeroSerie)
                  ) : (
                    <>
                      {line("Especificaciones", item.especificaciones)}
                      {line(
                        "Periféricos incluidos",
                        item.perifericosIncluidos?.join(", ") ||
                          "Sin periféricos",
                      )}
                    </>
                  )}
                </>
              )}
            </View>
          )}
          ListEmptyComponent={
            <View style={[s.panel, s.empty]}>
              <Txt style={[s.subtitle, { textAlign: "center" }]}>
                {assignments ? "No hay sesiones activas" : "Sin resultados"}
              </Txt>
              <Txt style={[s.muted, { textAlign: "center" }]}>
                {data.error
                  ? "No fue posible cargar la información. Intenta actualizar."
                  : search || filter !== "all"
                    ? "Prueba con otro filtro."
                    : assignments
                      ? "Las asignaciones aparecerán aquí cuando se ocupe una estación."
                      : "Todavía no hay registros."}
              </Txt>
            </View>
          }
          ListFooterComponent={
            <Txt style={[s.muted, { fontSize: 12, marginTop: 8 }]}>
              {rows.length} registros en esta vista.
            </Txt>
          }
        />
      )}
      {editing && (
        <AdminEditor
          kind={equipment ? "equipment" : "computer"}
          onClose={() => setEditing(false)}
          onSuccess={setMessage}
        />
      )}
      {target && (
        <AdminEditor
          kind="role"
          target={target}
          onClose={() => setTarget(null)}
          onSuccess={setMessage}
        />
      )}
      {selected && (
        <AssignmentModal
          assignment={selected}
          forced
          onClose={() => setSelected(null)}
          onSuccess={() => {
            setMessage("El equipo se liberó correctamente.");
            void data.refresh();
          }}
        />
      )}
    </Workspace>
  );
}
const a = StyleSheet.create({
  choice: {
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: "white",
    borderRadius: 8,
    minHeight: 44,
    paddingHorizontal: 16,
    justifyContent: "center",
  },
});
