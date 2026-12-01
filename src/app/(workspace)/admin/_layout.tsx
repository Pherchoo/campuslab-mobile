import { Stack, router } from "expo-router";
import { View } from "react-native";
import { useAuth } from "../../../context/AuthState";
import { AdminProvider } from "../../../context/AdminContext";
import { isAdmin } from "../../../utils/admin";
import { Button, Txt, s } from "../../../components/ui";
import Workspace from "../../../components/Workspace";
export default function AdminLayout() {
  const { session } = useAuth();
  if (!isAdmin(session?.user))
    return (
      <Workspace>
        <View style={s.center}>
          <Txt accessibilityRole="alert" style={s.subtitle}>
            Acceso restringido
          </Txt>
          <Txt style={[s.muted, { textAlign: "center" }]}>
            Esta sección está disponible solo para administradores.
          </Txt>
          <Button
            label="Volver a laboratorios"
            onPress={() => router.replace("/")}
          />
        </View>
      </Workspace>
    );
  return (
    <AdminProvider>
      <Stack id="admin" screenOptions={{ headerShown: false }} />
    </AdminProvider>
  );
}
