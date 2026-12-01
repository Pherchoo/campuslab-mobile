import { useState } from "react";
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAdmin } from "../context/AdminState";
import {
  validateComputer,
  validateEquipment,
  validateRole,
} from "../utils/admin";
import { Button, C, Icon, Input, Notice, Txt, s } from "./ui";
export default function AdminEditor({
  kind,
  target = null,
  onClose,
  onSuccess,
}) {
  const { labs, createComputer, createEquipment, changeRole, currentUser } =
      useAdmin(),
    insets = useSafeAreaInsets();
  const [values, setValues] = useState({
      numeroInventario: "",
      laboratorio: "",
      especificaciones: "",
      perifericosIncluidos: "Monitor, Teclado, Mouse",
      tipo: "Proyector",
      numeroSerie: "",
      rol: target?.rol === "ADMIN" ? "USER" : "ADMIN",
    }),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const title =
    kind === "computer"
      ? "Registrar computadora"
      : kind === "equipment"
        ? "Registrar equipo periférico"
        : "Cambiar rol de usuario";
  const handleChange = (name) => (value) => {
    setValues((v) => ({ ...v, [name]: value }));
    setError("");
  };
  async function handleSubmit() {
    if (busy) return;
    const message =
      kind === "computer"
        ? validateComputer(values)
        : kind === "equipment"
          ? validateEquipment(values)
          : validateRole(currentUser, target, values.rol);
    if (message) {
      setError(message);
      return;
    }
    setBusy(true);
    setError("");
    try {
      if (kind === "computer") await createComputer(values);
      else if (kind === "equipment") await createEquipment(values);
      else await changeRole(target, values.rol);
      onSuccess(
        kind === "role"
          ? "El rol se actualizó correctamente."
          : "El equipo se registró correctamente.",
      );
      onClose();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  function field(name, label, placeholder, multiline = false) {
    return (
      <Input
        label={label}
        value={values[name]}
        onChangeText={handleChange(name)}
        placeholder={placeholder}
        multiline={multiline}
        disabled={busy}
      />
    );
  }
  function choices(name, options) {
    return (
      <View style={[s.wrap, { marginBottom: 20 }]}>
        {options.map((value) => (
          <Pressable
            key={value}
            accessibilityRole="button"
            accessibilityLabel={value}
            accessibilityState={{ selected: values[name] === value }}
            disabled={busy}
            onPress={() => handleChange(name)(value)}
            style={[a.choice, values[name] === value && a.selected]}
          >
            <Txt
              style={{
                fontSize: 13,
                color: values[name] === value ? "white" : C.blue,
              }}
            >
              {value}
            </Txt>
          </Pressable>
        ))}
      </View>
    );
  }
  return (
    <Modal
      visible
      transparent
      animationType="fade"
      onRequestClose={() => {
        if (!busy) onClose();
      }}
    >
      <KeyboardAvoidingView
        style={[
          a.overlay,
          {
            paddingTop: Math.max(insets.top, 12),
            paddingBottom: Math.max(insets.bottom, 12),
          },
        ]}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <View style={a.dialog} accessibilityViewIsModal>
          <View style={a.head}>
            <Txt
              accessibilityRole="header"
              style={[s.subtitle, { fontSize: 18, flex: 1 }]}
            >
              {title}
            </Txt>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Cerrar diálogo"
              onPress={onClose}
              disabled={busy}
              style={a.close}
            >
              <Icon name="x" color={C.muted} />
            </Pressable>
          </View>
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ padding: 20 }}
          >
            <Notice message={error} />
            {kind === "role" ? (
              <>
                <Txt style={s.muted}>
                  Actualiza los permisos de {target.nombre}.
                </Txt>
                <Txt style={[s.muted, { marginTop: 8, marginBottom: 20 }]}>
                  {target.email} · Rol actual: {target.rol}
                </Txt>
                <Txt style={s.label}>Nuevo rol</Txt>
                {choices("rol", ["USER", "ADMIN"])}
                <Txt style={s.muted}>
                  ADMIN permite registrar equipos, liberar sesiones de otros
                  usuarios y gestionar roles.
                </Txt>
              </>
            ) : (
              <>
                {kind === "computer" ? (
                  field(
                    "numeroInventario",
                    "Número de inventario",
                    "Ej. UTR-PC-A09",
                  )
                ) : (
                  <>
                    <Txt style={s.label}>Tipo de equipo</Txt>
                    {choices("tipo", ["Proyector", "Switch", "Cable HDMI"])}
                    {field("numeroSerie", "Número de serie", "Ej. EPS-12345")}
                  </>
                )}
                {field("laboratorio", "Laboratorio", "Ej. Lab-A")}
                {labs.length > 0 && (
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    style={{ marginTop: -10, marginBottom: 16 }}
                    contentContainerStyle={{ gap: 8 }}
                  >
                    {labs.map((l) => (
                      <Pressable
                        key={l}
                        accessibilityRole="button"
                        accessibilityLabel={`Usar ${l}`}
                        disabled={busy}
                        onPress={() => handleChange("laboratorio")(l)}
                        style={a.choice}
                      >
                        <Txt style={{ fontSize: 12, color: C.blue }}>{l}</Txt>
                      </Pressable>
                    ))}
                  </ScrollView>
                )}
                {kind === "computer" && (
                  <>
                    {field(
                      "especificaciones",
                      "Especificaciones",
                      "Procesador, memoria y almacenamiento",
                      true,
                    )}
                    {field(
                      "perifericosIncluidos",
                      "Periféricos incluidos",
                      "Monitor, Teclado, Mouse",
                    )}
                    <Txt style={[s.muted, { fontSize: 12 }]}>
                      Separa los periféricos con comas.
                    </Txt>
                  </>
                )}
              </>
            )}
          </ScrollView>
          <View style={a.footer}>
            <Button
              label="Cancelar"
              secondary
              onPress={onClose}
              disabled={busy}
              style={{ flex: 1 }}
            />
            <Button
              label={kind === "role" ? "Guardar cambio" : "Registrar equipo"}
              onPress={handleSubmit}
              busy={busy}
              style={{ flex: 1.5 }}
            />
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
const a = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(20,30,40,.4)",
    justifyContent: "center",
    paddingHorizontal: 12,
  },
  dialog: {
    width: "100%",
    maxWidth: 520,
    alignSelf: "center",
    backgroundColor: "white",
    borderRadius: 12,
    maxHeight: "100%",
    overflow: "hidden",
  },
  head: {
    flexDirection: "row",
    alignItems: "center",
    paddingLeft: 20,
    paddingRight: 12,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderColor: C.border,
  },
  close: {
    height: 44,
    width: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  footer: {
    flexDirection: "row",
    padding: 16,
    gap: 10,
    borderTopWidth: 1,
    borderColor: C.border,
  },
  choice: {
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: "white",
    borderRadius: 8,
    minHeight: 44,
    paddingHorizontal: 14,
    justifyContent: "center",
  },
  selected: { backgroundColor: C.blue, borderColor: C.blue },
});
