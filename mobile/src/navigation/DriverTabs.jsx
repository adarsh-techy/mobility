import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { Ionicons } from "@expo/vector-icons";

import DriverHomeScreen    from "../screens/driver/DriverHomeScreen";
import DriverHistoryScreen from "../screens/driver/DriverHistoryScreen";
import DriverProfileScreen from "../screens/driver/DriverProfileScreen";

const Tab = createBottomTabNavigator();

export default function DriverTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor:   "#1a3a6b",
        tabBarInactiveTintColor: "#9ca3af",
        tabBarStyle: {
          backgroundColor: "#ffffff",
          borderTopColor:  "#e5e7eb",
          borderTopWidth:  1,
          paddingBottom:   8,
          paddingTop:      4,
          height:          64,
        },
        tabBarLabelStyle: { fontSize: 10, fontWeight: "600" },
        tabBarIcon: ({ focused, color }) => {
          const icons = {
            Tasks:   focused ? "list-circle"   : "list-circle-outline",
            History: focused ? "checkmark-done-circle" : "checkmark-done-circle-outline",
            Profile: focused ? "person-circle" : "person-circle-outline",
          };
          return <Ionicons name={icons[route.name] || "ellipse"} size={22} color={color} />;
        },
      })}
    >
      <Tab.Screen name="Tasks"   component={DriverHomeScreen}    options={{ tabBarLabel: "My Tasks" }} />
      <Tab.Screen name="History" component={DriverHistoryScreen} options={{ tabBarLabel: "History" }} />
      <Tab.Screen name="Profile" component={DriverProfileScreen} options={{ tabBarLabel: "Profile" }} />
    </Tab.Navigator>
  );
}
