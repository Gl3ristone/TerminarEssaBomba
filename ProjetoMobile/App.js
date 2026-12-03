import React, { useEffect, useState } from "react";
import { Alert, BackHandler, Platform, StatusBar } from "react-native";
import { api } from "./src/api/client";
import LoadingScreen from "./src/components/LoadingScreen";
import LoginScreen from "./src/screens/LoginScreen";
import RegisterScreen from "./src/screens/RegisterScreen";
import HomeScreen from "./src/screens/HomeScreen";
import LaboratoriesScreen from "./src/screens/LaboratoriesScreen";
import EquipmentScreen from "./src/screens/EquipmentScreen";
import ReservationsScreen from "./src/screens/ReservationsScreen";
import NewLaboratoryReservationScreen from "./src/screens/NewLaboratoryReservationScreen";
import CombinedReservationScreen from "./src/screens/CombinedReservationScreen";
import NewEquipmentReservationScreen from "./src/screens/NewEquipmentReservationScreen";
import ProfileScreen from "./src/screens/ProfileScreen";
import EditReservationScreen from "./src/screens/EditReservationScreen";
import ReportScreen from "./src/screens/ReportScreen";

const screenMap = {
  Home: HomeScreen,
  Laboratorios: LaboratoriesScreen,
  Equipamentos: EquipmentScreen,
  Reservas: ReservationsScreen,
  EditarReserva: EditReservationScreen,
  Relatorio: ReportScreen,
  NovaReservaLaboratorio: NewLaboratoryReservationScreen,
  NovaReserva: CombinedReservationScreen,
  NovaReservaEquipamento: NewEquipmentReservationScreen,
  Perfil: ProfileScreen,
};

export default function App() {
  const [user, setUser] = useState(null);
  const [stack, setStack] = useState([{ name: "Login", params: {} }]);
  const [starting, setStarting] = useState(true);
  const current = stack[stack.length - 1];

  useEffect(() => {
    let active = true;
    api.restoreSession()
      .then((restoredUser) => {
        if (!active) return;
        if (restoredUser) {
          setUser(restoredUser);
          setStack([{ name: "Home", params: {} }]);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setStarting(false);
      });
    return () => { active = false; };
  }, []);

  function navigate(name, params = {}) {
    setStack((items) => [...items, { name, params }]);
  }

  function navigateTab(name) {
    setStack([{ name, params: {} }]);
  }

  function goBack() {
    setStack((items) => {
      if (items.length > 1) return items.slice(0, -1);
      if (user && items[0]?.name !== "Home") return [{ name: "Home", params: {} }];
      return items;
    });
  }

  function authenticated(nextUser) {
    setUser(nextUser);
    setStack([{ name: "Home", params: {} }]);
  }

  async function logout() {
    await api.logout();
    setUser(null);
    setStack([{ name: "Login", params: {} }]);
  }

  useEffect(() => {
    if (starting) return undefined;
    if (Platform.OS === "web") return undefined;

    const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
      if (stack.length > 1) {
        setStack((items) => items.length > 1 ? items.slice(0, -1) : items);
        return true;
      }

      if (user && current.name !== "Home") {
        setStack([{ name: "Home", params: {} }]);
        return true;
      }

      Alert.alert("Sair do aplicativo?", "Deseja fechar o ReservouLabou?", [
        { text: "Continuar usando", style: "cancel" },
        { text: "Sair", style: "destructive", onPress: () => BackHandler.exitApp() },
      ]);
      return true;
    });

    return () => subscription.remove();
  }, [starting, stack.length, user, current.name]);

  if (starting) return <LoadingScreen />;
  if (current.name === "Login") {
    return <><StatusBar barStyle="dark-content" backgroundColor="#ffffff" /><LoginScreen onAuthenticated={authenticated} onRegister={() => navigate("Register")} /></>;
  }
  if (current.name === "Register") {
    return <><StatusBar barStyle="dark-content" backgroundColor="#ffffff" /><RegisterScreen onAuthenticated={authenticated} onBack={goBack} /></>;
  }

  const Screen = screenMap[current.name] || HomeScreen;
  return (
    <>
      <StatusBar barStyle="dark-content" backgroundColor="#ffffff" />
      <Screen
        user={user}
        params={current.params}
        navigate={navigate}
        navigateTab={navigateTab}
        onBack={current.name !== "Home" ? goBack : undefined}
        onLogout={logout}
      />
    </>
  );
}





