import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { View, ActivityIndicator } from "react-native";
import { useAuth } from "../context/AuthContext";
import LoginScreen from "../screens/LoginScreen";
import CustomerTabs from "./CustomerTabs";
import DriverTabs from "./DriverTabs";

const Stack = createNativeStackNavigator();

export default function RootNavigator() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: "#fff" }}>
        <ActivityIndicator size="large" color="#1a3a6b" />
      </View>
    );
  }

  const isDriver = user?.role === "Driver";

  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false, animation: "fade" }}>
        {!user ? (
          <Stack.Screen name="Login" component={LoginScreen} />
        ) : isDriver ? (
          <Stack.Screen name="DriverApp" component={DriverTabs} />
        ) : (
          <Stack.Screen name="CustomerApp" component={CustomerTabs} />
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
