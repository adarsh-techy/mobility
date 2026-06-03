import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { Ionicons } from "@expo/vector-icons";

import ShowroomScreen        from "../screens/customer/ShowroomScreen";
import AllVehiclesScreen     from "../screens/customer/AllVehiclesScreen";
import VehicleDetailScreen   from "../screens/customer/VehicleDetailScreen";
import BookNowScreen         from "../screens/customer/BookNowScreen";
import DocumentUploadScreen  from "../screens/customer/DocumentUploadScreen";
import ScheduleDriveScreen   from "../screens/customer/ScheduleDriveScreen";
import MyOrdersScreen        from "../screens/customer/MyOrdersScreen";
import OrderDetailScreen     from "../screens/customer/OrderDetailScreen";
import NotificationsScreen   from "../screens/customer/NotificationsScreen";
import ProfileScreen         from "../screens/customer/ProfileScreen";
import MyTestDrivesScreen        from "../screens/customer/MyTestDrivesScreen";
import TestDriveDetailScreen    from "../screens/customer/TestDriveDetailScreen";

const Tab      = createBottomTabNavigator();
const SStack   = createNativeStackNavigator();
const OStack   = createNativeStackNavigator();
const PStack   = createNativeStackNavigator();

function ShowroomStack() {
  return (
    <SStack.Navigator screenOptions={{ headerShown: false }}>
      <SStack.Screen name="ShowroomList"   component={ShowroomScreen} />
      <SStack.Screen name="AllVehicles"    component={AllVehiclesScreen} />
      <SStack.Screen name="VehicleDetail"  component={VehicleDetailScreen} />
      <SStack.Screen name="BookNow"        component={BookNowScreen} />
      <SStack.Screen name="DocumentUpload" component={DocumentUploadScreen} />
      <SStack.Screen name="ScheduleDrive"  component={ScheduleDriveScreen} />
    </SStack.Navigator>
  );
}

function OrdersStack() {
  return (
    <OStack.Navigator screenOptions={{ headerShown: false }}>
      <OStack.Screen name="MyOrdersList" component={MyOrdersScreen} />
      <OStack.Screen name="OrderDetail"  component={OrderDetailScreen} />
    </OStack.Navigator>
  );
}

function ProfileStack() {
  return (
    <PStack.Navigator screenOptions={{ headerShown: false }}>
      <PStack.Screen name="ProfileMain"        component={ProfileScreen} />
      <PStack.Screen name="MyTestDrives"       component={MyTestDrivesScreen} />
      <PStack.Screen name="TestDriveDetail"    component={TestDriveDetailScreen} />
    </PStack.Navigator>
  );
}

export default function CustomerTabs() {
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
        tabBarIcon: ({ focused, color, size }) => {
          const icons = {
            Showroom:      focused ? "home"              : "home-outline",
            Orders:        focused ? "receipt"           : "receipt-outline",
            Notifications: focused ? "notifications"     : "notifications-outline",
            Profile:       focused ? "person-circle"     : "person-circle-outline",
          };
          return <Ionicons name={icons[route.name] || "ellipse"} size={22} color={color} />;
        },
      })}
    >
      <Tab.Screen name="Showroom"      component={ShowroomStack}      options={{ tabBarLabel: "Home" }} />
      <Tab.Screen name="Orders"        component={OrdersStack}        options={{ tabBarLabel: "My Orders" }} />
      <Tab.Screen name="Notifications" component={NotificationsScreen} options={{ tabBarLabel: "Alerts" }} />
      <Tab.Screen name="Profile"       component={ProfileStack}       options={{ tabBarLabel: "Profile" }} />
    </Tab.Navigator>
  );
}
