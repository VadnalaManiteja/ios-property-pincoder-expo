// import {
//   getMessaging,
//   requestPermission,
//   registerDeviceForRemoteMessages,
//   getToken,
//   deleteToken,
//   onMessage,
//   onTokenRefresh,
//   onNotificationOpenedApp,
//   getInitialNotification,
// } from "@react-native-firebase/messaging";
// import * as Device from "expo-device";
// import * as Location from "expo-location";
// import * as Notifications from "expo-notifications";
// import { useEffect, useRef, useState, useCallback } from "react";
// import {
//   Alert,
//   BackHandler,
//   Platform,
//   SafeAreaView,
//   StyleSheet,
//   StatusBar,
//   Text,
//   TouchableOpacity,
//   View,
// } from "react-native";
// import { WebView } from "react-native-webview";
// import Constants from "expo-constants";
// import { Linking } from "react-native";

// import { useSubscription } from "./src/hooks/useSubscription";

// const WEBSITE_URL = "https://test.propertypincoder.com";

// // Show notifications (banner + sound) even while the app is open
// Notifications.setNotificationHandler({
//   handleNotification: async () => ({
//     shouldShowBanner: true,
//     shouldShowList: true,
//     shouldPlaySound: true,
//     shouldSetBadge: false,
//   }),
// });

// // Only allow in-app paths from a notification ("/property/12"),
// // never a full URL, so a bad payload can't open another site.
// const safePath = (url) =>
//   typeof url === "string" && url.startsWith("/") && !url.startsWith("//")
//     ? url
//     : null;

// export default function App() {
//   const webviewRef = useRef(null);

//     const { packages, purchasePackage } = useSubscription();

//   const [location, setLocation] = useState(null);
//   const [canGoBack, setCanGoBack] = useState(false);
//   const [showWebApp, setShowWebApp] = useState(false);
//   const [fcmToken, setFcmToken] = useState("");
//   const [webViewLoaded, setWebViewLoaded] = useState(false);

//   const showWebAppRef = useRef(false);
//   const startPathRef = useRef("/");

//   /* =========================
//      1️⃣ GET LOCATION (NATIVE)
//   ========================= */
//   useEffect(() => {
//     (async () => {
//       const { status } =
//         await Location.requestForegroundPermissionsAsync();

//       if (status !== "granted") {
//         Alert.alert(
//           "Permission denied",
//           "Location permission is required."
//         );
//         return;
//       }

//       const loc = await Location.getCurrentPositionAsync({});
//       setLocation(loc);
//     })();
//   }, []);

//   /* =========================
//      FCM (PUSH NOTIFICATIONS)
//   ========================= */
//   async function registerForPushNotificationsAsync() {
//     try {
//       if (!Device.isDevice) {
//         console.log("Push needs a physical device");
//         return;
//       }

//       const { status: existingStatus } =
//         await Notifications.getPermissionsAsync();

//       let finalStatus = existingStatus;

//       if (existingStatus !== "granted") {
//         const { status } = await Notifications.requestPermissionsAsync();
//         finalStatus = status;
//       }

//       if (finalStatus !== "granted") {
//         console.log("Notification permission denied");
//         return;
//       }

//       const messaging = getMessaging();
//       await registerDeviceForRemoteMessages(messaging);
//       await requestPermission(messaging);

//       const token = await getToken(messaging);
//       console.log("FCM TOKEN:", token);
//       setFcmToken(token);
//     } catch (error) {
//       console.log("FCM ERROR:", error);
//     }
//   }

//   // Open a page inside the WebView (used when a notification is tapped)
//   const openPath = useCallback((path) => {
//     if (!showWebAppRef.current || !webviewRef.current) {
//       // Welcome screen still showing / app was killed: start WebView on that page
//       startPathRef.current = path;
//       showWebAppRef.current = true;
//       setShowWebApp(true);
//       return;
//     }
//     webviewRef.current.injectJavaScript(
//       `window.location.href = ${JSON.stringify(WEBSITE_URL + path)}; true;`
//     );
//   }, []);

//   useEffect(() => {
//     registerForPushNotificationsAsync();

//     const messaging = getMessaging();

//     // Token changed -> give the new one to the website
//     const unsubRefresh = onTokenRefresh(messaging, (token) => {
//       setFcmToken(token);
//     });

//     const unsubForeground = onMessage(messaging, async (remoteMessage) => {
//       console.log("Foreground notification:", remoteMessage);
//     });

//     // Tapped while app was in background
//     const unsubOpened = onNotificationOpenedApp(messaging, (remoteMessage) => {
//       const path = safePath(remoteMessage?.data?.url);
//       if (path) openPath(path);
//     });

//     // Tapped while app was killed
//     getInitialNotification(messaging).then((remoteMessage) => {
//       const path = safePath(remoteMessage?.data?.url);
//       if (path) openPath(path);
//     });

//     return () => {
//       unsubRefresh();
//       unsubForeground();
//       unsubOpened();
//     };
//   }, [openPath]);

//   /* =========================
//      SEND FCM TOKEN TO WEBSITE
//   ========================= */
//   useEffect(() => {
//     if (!webViewLoaded || !fcmToken) return;

//     webviewRef.current?.injectJavaScript(`
//       (function () {
//         window.fcmToken = ${JSON.stringify(fcmToken)};
//         window.dispatchEvent(
//           new CustomEvent('appDataFromNative', {
//             detail: { fcmToken: ${JSON.stringify(fcmToken)} }
//           })
//         );
//       })();
//       true;
//     `);
//   }, [webViewLoaded, fcmToken]);

//   /* =========================
//      2️⃣ ANDROID BACK BUTTON
//   ========================= */
//   useEffect(() => {
//     const backHandler = BackHandler.addEventListener(
//       "hardwareBackPress",
//       () => {
//         if (!showWebApp) return false;

//         if (canGoBack && webviewRef.current) {
//           webviewRef.current.goBack();
//           return true;
//         }
//         return false;
//       }
//     );

//     return () => backHandler.remove();
//   }, [canGoBack, showWebApp]);

//   /* =========================
//      3️⃣ INJECT JS INTO WEB
//   ========================= */
//  const onLoadEnd = useCallback(() => {
//   if (!webviewRef.current) return;

//   const formattedPlans = packages.map((pkg) => ({
//     id: pkg.identifier,
//     productId: pkg.product.identifier,
//     title: pkg.product.title,
//     price: pkg.product.priceString,
//     description: pkg.product.description,
//   }));

//   webviewRef.current.injectJavaScript(`
//     (function () {
//       // ✅ Viewport fix (your existing code)
//       let meta = document.querySelector('meta[name=viewport]');
//       if (!meta) {
//         meta = document.createElement('meta');
//         meta.name = 'viewport';
//         document.head.appendChild(meta);
//       }

//       meta.content =
//         'width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no';

//       document.documentElement.style.overflowX = 'hidden';
//       document.body.style.overflowX = 'hidden';
//       document.body.style.touchAction = 'pan-y';

//       // ✅ Location (your existing)
//       window.dispatchEvent(
//         new CustomEvent('locationFromApp', {
//           detail: {
//             latitude: ${location?.coords?.latitude || null},
//             longitude: ${location?.coords?.longitude || null}
//           }
//         })
//       );

//       // ✅ iOS detection
//       window.isIOSApp = ${Platform.OS === "ios"};

//       // ✅ Apple plans
//       window.dispatchEvent(
//         new CustomEvent('APPLE_PLANS', {
//           detail: ${JSON.stringify(formattedPlans)}
//         })
//       );
//     })();
//     true;
//   `);
// }, [location, packages]);

//   // Expo App.js
// // UPDATED handleMessage() function

// const handleMessage = async (event) => {
//   try {
//     const data = JSON.parse(event.nativeEvent.data);

//     // Website logged the user out (it already removed the token on the server).
//     // Delete the device token so the next user who logs in gets a fresh one.
//     if (data.type === "LOGOUT") {
//       try {
//         const messaging = getMessaging();
//         await deleteToken(messaging);
//         setFcmToken(await getToken(messaging));
//       } catch (e) {
//         console.log("Logout token reset failed:", e.message);
//       }
//       return;
//     }

//     if (data.type === "BUY_SUBSCRIPTION") {
//       const {
//         productId,
//         user_id,
//         plan_name,    // ✅ now destructured
//         user_type,    // ✅ now destructured
//         plan_id,      // ✅ now destructured
//       } = data;

//       const pkg = packages.find(p => p.product.identifier === productId);

//       if (!pkg) {
//         Alert.alert("Error", "Plan not found on App Store");
//         return;
//       }

//       // Opens Apple's native payment sheet
//       const success = await purchasePackage(pkg);

//       if (success) {
//         try {
//           // ✅ Save properly into sub_user table via Django
//           const response = await fetch("https://landnest.net:81/verify-ios-purchase/", {
//             method: "POST",
//             headers: { "Content-Type": "application/json" },
//             body: JSON.stringify({
//               user_id: user_id,
//               plan_id: plan_id,
//               plan_name: plan_name,    // ✅ your DB plan name e.g. "6 Months"
//               user_type: user_type,    // ✅ actual user type e.g. "Agent"
//             }),
//           });

//           const result = await response.json();
//           console.log("Saved Response:", result);

//           if (response.ok) {
//             // ✅ Tell WebView it worked — triggers SUBSCRIPTION_ACTIVATED
//             webviewRef.current.injectJavaScript(`
//               window.dispatchEvent(new CustomEvent('SUBSCRIPTION_ACTIVATED', {
//                 detail: { plan_name: '${plan_name}', user_type: '${user_type}' }
//               }));
//               true;
//             `);
//           } else {
//             Alert.alert("Warning", "Purchased but saving failed. Contact support.");
//           }
//         } catch (err) {
//           console.log("API Error:", err);
//           Alert.alert("Warning", "Purchased but server sync failed.");
//         }
//       }
//     }
//   } catch (e) {
//     console.log("Message error:", e.message);
//   }
// };

//   /* =========================
//      🔵 NATIVE WELCOME SCREEN
//   ========================= */
//   if (!showWebApp) {
//     return (
//       <SafeAreaView style={styles.safeArea}>
//         <StatusBar barStyle="dark-content" backgroundColor="#ffffff" />

//         <View style={styles.welcomeContainer}>
//           <Text style={styles.title}>PropertyPincoder</Text>
//           <Text style={styles.subtitle}>
//             Buy, Sell & Rent Properties Easily
//           </Text>

//           <TouchableOpacity
//             style={styles.button}
//             onPress={() => {
//               showWebAppRef.current = true;
//               setShowWebApp(true);
//             }}
//           >
//             <Text style={styles.buttonText}>Continue to App</Text>
//           </TouchableOpacity>
//         </View>
//       </SafeAreaView>
//     );
//   }

//   /* =========================
//      🔵 WEBVIEW (MAIN APP)
//   ========================= */
//   return (
//     <SafeAreaView style={styles.safeArea}>
//       <StatusBar barStyle="dark-content" backgroundColor="#ffffff" />

//      <WebView
//   ref={webviewRef}
//   source={{ uri: WEBSITE_URL + startPathRef.current }}

//   originWhitelist={["*"]}
//   setSupportMultipleWindows={false}

//   // ⭐ ADD THESE
//   sharedCookiesEnabled={true}
//   thirdPartyCookiesEnabled={true}
//   cacheEnabled={true}
//   incognito={false}

//   onShouldStartLoadWithRequest={(request) => {
//     const url = request.url;

//     if (url.startsWith("https://test.propertypincoder.com/")) {
//       return true;
//     }

//     if (url.startsWith("https://api.razorpay.com")) {
//       return true;
//     }

//     if (url.includes("razorpay")) {
//       return true;
//     }

//     if (
//       url.startsWith(
//         "https://www.apple.com/legal/internet-services/itunes/dev/stdeula/"
//       )
//     ) {
//       return true;
//     }

//     if (
//       url.startsWith(
//         "https://propertypincoder.com/privacy-policy"
//       )
//     ) {
//       return true;
//     }

//     if (
//       url.startsWith("tel:") ||
//       url.startsWith("mailto:") ||
//       url.startsWith("geo:") ||
//       url.includes("maps.apple.com") ||
//       url.includes("google.com/maps")
//     ) {
//       Linking.openURL(url);
//       return false;
//     }

//     return false;
//   }}

//   onOpenWindow={(event) => {
//     const url = event?.nativeEvent?.targetUrl;
//     if (url) {
//       Linking.openURL(url);
//     }
//   }}

//   scalesPageToFit={false}
//   bounces={false}
//   showsHorizontalScrollIndicator={false}
//   showsVerticalScrollIndicator={false}
//   allowsBackForwardNavigationGestures={true}

//   onNavigationStateChange={(navState) =>
//     setCanGoBack(navState.canGoBack)
//   }

//   onLoadStart={() => setWebViewLoaded(false)}
//   onLoadEnd={() => {
//     onLoadEnd();
//     setWebViewLoaded(true);
//   }}
//   onMessage={handleMessage}

//   javaScriptEnabled={true}
//   domStorageEnabled={true}
//   startInLoadingState={true}

//   style={styles.webview}
// />
//     </SafeAreaView>
//   );
// }

// /* =========================
//    🎨 STYLES
// ========================= */
// const styles = StyleSheet.create({
//   safeArea: {
//     flex: 1,
//     backgroundColor: "#ffffff",
//     paddingTop:
//       Platform.OS === "android" ? Constants.statusBarHeight : 0,
//   },
//   webview: {
//     flex: 1,
//   },
//   welcomeContainer: {
//     flex: 1,
//     justifyContent: "center",
//     alignItems: "center",
//     padding: 24,
//   },
//   title: {
//     fontSize: 28,
//     fontWeight: "bold",
//     marginBottom: 10,
//   },
//   subtitle: {
//     fontSize: 16,
//     textAlign: "center",
//     marginBottom: 30,
//     color: "#555",
//   },
//   button: {
//     backgroundColor: "#000",
//     paddingVertical: 14,
//     paddingHorizontal: 30,
//     borderRadius: 8,
//   },
//   buttonText: {
//     color: "#fff",
//     fontSize: 16,
//     fontWeight: "600",
//   },
// });

import {
  getMessaging,
  requestPermission,
  registerDeviceForRemoteMessages,
  getToken,
  deleteToken,
  onMessage,
  onTokenRefresh,
  onNotificationOpenedApp,
  getInitialNotification,
} from "@react-native-firebase/messaging";
import * as Device from "expo-device";
import * as Location from "expo-location";
import * as Notifications from "expo-notifications";
import { useEffect, useRef, useState, useCallback } from "react";
import {
  Alert,
  AppState,
  BackHandler,
  Platform,
  SafeAreaView,
  StyleSheet,
  StatusBar,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { WebView } from "react-native-webview";
import Constants from "expo-constants";
import { Linking } from "react-native";

import { useSubscription } from "./src/hooks/useSubscription";

const WEBSITE_URL = "https://app.propertypincoder.com";

const LANDNEST_CHANNEL_ID = "landnest_property_v1";

async function configureLandnestNotifications() {
  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync(LANDNEST_CHANNEL_ID, {
      name: "Landnest Property Activities",
      importance: Notifications.AndroidImportance.HIGH,
      sound: "landnest_update.mp3",
      vibrationPattern: [0, 250, 250, 250],
      enableVibrate: true,
    });
  }
}

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

const safePath = (url) =>
  typeof url === "string" && url.startsWith("/") && !url.startsWith("//")
    ? url
    : null;

export default function App() {
  const webviewRef = useRef(null);

  const { packages, purchasePackage } = useSubscription();

  const [location, setLocation] = useState(null);
  const [canGoBack, setCanGoBack] = useState(false);
  const [showWebApp, setShowWebApp] = useState(false);
  const [fcmToken, setFcmToken] = useState("");
  const [webViewLoaded, setWebViewLoaded] = useState(false);

  const showWebAppRef = useRef(false);
  const startPathRef = useRef("/");
  const appStateRef = useRef(AppState.currentState);
  const lastForegroundAtRef = useRef(0);
  const webViewLoadedRef = useRef(false);

  /* =========================
     1️⃣ GET LOCATION (NATIVE)
  ========================= */
  useEffect(() => {
    (async () => {
      const { status } =
        await Location.requestForegroundPermissionsAsync();

      if (status !== "granted") {
        Alert.alert(
          "Permission denied",
          "Location permission is required."
        );
        return;
      }

      const loc = await Location.getCurrentPositionAsync({});
      setLocation(loc);
    })();
  }, []);

  /* =========================
     FCM (PUSH NOTIFICATIONS)
  ========================= */
  async function registerForPushNotificationsAsync() {
    try {
      if (!Device.isDevice) {
        console.log("Push needs a physical device");
        return;
      }

      await configureLandnestNotifications();

      const { status: existingStatus } =
        await Notifications.getPermissionsAsync();

      let finalStatus = existingStatus;

      if (existingStatus !== "granted") {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
      }

      if (finalStatus !== "granted") {
        console.log("Notification permission denied");
        return;
      }

      const messaging = getMessaging();
      await registerDeviceForRemoteMessages(messaging);
      await requestPermission(messaging);

      const token = await getToken(messaging);
      console.log("FCM TOKEN:", token);
      setFcmToken(token);
    } catch (error) {
      console.log("FCM ERROR:", error);
    }
  }

  const openPath = useCallback((path) => {
    if (!showWebAppRef.current || !webviewRef.current) {
      startPathRef.current = path;
      showWebAppRef.current = true;
      setShowWebApp(true);
      return;
    }
    webviewRef.current.injectJavaScript(
      `window.location.href = ${JSON.stringify(WEBSITE_URL + path)}; true;`
    );
  }, []);

  useEffect(() => {
    registerForPushNotificationsAsync();

    const messaging = getMessaging();

    const unsubRefresh = onTokenRefresh(messaging, (token) => {
      setFcmToken(token);
    });

    const unsubForeground = onMessage(messaging, async (remoteMessage) => {
      console.log("Foreground notification:", remoteMessage);
      try {
        await Notifications.scheduleNotificationAsync({
          content: {
            title: remoteMessage.notification?.title || "Landnest",
            body: remoteMessage.notification?.body || "",
            data: remoteMessage.data || {},
            sound: Platform.OS === "ios" ? "landnest_update.wav" : "landnest_update.mp3",
          },
          trigger: Platform.OS === "android"
            ? { channelId: LANDNEST_CHANNEL_ID, seconds: 1, type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL }
            : null,
        });
      } catch (error) {
        console.log("Foreground notification display failed:", error);
      }
    });

    const unsubOpened = onNotificationOpenedApp(messaging, (remoteMessage) => {
      const path = safePath(remoteMessage?.data?.url);
      if (path) openPath(path);
    });

    getInitialNotification(messaging).then((remoteMessage) => {
      const path = safePath(remoteMessage?.data?.url);
      if (path) openPath(path);
    });

    return () => {
      unsubRefresh();
      unsubForeground();
      unsubOpened();
    };
  }, [openPath]);

  /* =========================
     SEND FCM TOKEN TO WEBSITE
  ========================= */
  useEffect(() => {
    if (!webViewLoaded || !fcmToken) return;

    webviewRef.current?.injectJavaScript(`
      (function () {
        window.fcmToken = ${JSON.stringify(fcmToken)};
        window.dispatchEvent(
          new CustomEvent('appDataFromNative', {
            detail: { fcmToken: ${JSON.stringify(fcmToken)} }
          })
        );
      })();
      true;
    `);
  }, [webViewLoaded, fcmToken]);

  /* =========================
     🆕 APP STATE → NATIVE APP OPENED EVENT
     Fires when app comes to foreground (or first load).
     React web uses this to reset its 30s → 2min popup schedule.
  ========================= */
  const notifyWebAppOpened = useCallback((reason = "foreground") => {
    if (!webViewLoadedRef.current || !webviewRef.current) return;

    // Debounce: ignore duplicates within 1 second (some devices fire twice)
    const now = Date.now();
    if (now - lastForegroundAtRef.current < 1000) return;
    lastForegroundAtRef.current = now;

    webviewRef.current.injectJavaScript(`
      (function () {
        try {
          window.dispatchEvent(new Event('nativeAppOpened'));
          console.log('[native] nativeAppOpened fired (${reason})');
        } catch (e) {}
      })();
      true;
    `);
  }, []);

  useEffect(() => {
    const sub = AppState.addEventListener("change", (nextState) => {
      const prev = appStateRef.current;
      appStateRef.current = nextState;

      // Transitioning INTO active = app opened / came back from background
      if (nextState === "active" && prev !== "active") {
        // Small delay lets WebView finish any pending resume work
        setTimeout(() => notifyWebAppOpened("foreground"), 150);
      }
    });

    return () => sub.remove();
  }, [notifyWebAppOpened]);

  /* =========================
     2️⃣ ANDROID BACK BUTTON
  ========================= */
  useEffect(() => {
    const backHandler = BackHandler.addEventListener(
      "hardwareBackPress",
      () => {
        if (!showWebApp) return false;

        if (canGoBack && webviewRef.current) {
          webviewRef.current.goBack();
          return true;
        }
        return false;
      }
    );

    return () => backHandler.remove();
  }, [canGoBack, showWebApp]);

  /* =========================
     3️⃣ INJECT JS INTO WEB
  ========================= */
  const onLoadEnd = useCallback(() => {
    if (!webviewRef.current) return;

    const formattedPlans = packages.map((pkg) => ({
      id: pkg.identifier,
      productId: pkg.product.identifier,
      title: pkg.product.title,
      price: pkg.product.priceString,
      description: pkg.product.description,
    }));

    webviewRef.current.injectJavaScript(`
      (function () {
        let meta = document.querySelector('meta[name=viewport]');
        if (!meta) {
          meta = document.createElement('meta');
          meta.name = 'viewport';
          document.head.appendChild(meta);
        }

        meta.content =
          'width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no';

        document.documentElement.style.overflowX = 'hidden';
        document.body.style.overflowX = 'hidden';
        document.body.style.touchAction = 'pan-y';

        window.dispatchEvent(
          new CustomEvent('locationFromApp', {
            detail: {
              latitude: ${location?.coords?.latitude || null},
              longitude: ${location?.coords?.longitude || null}
            }
          })
        );

        window.isIOSApp = ${Platform.OS === "ios"};

        window.dispatchEvent(
          new CustomEvent('APPLE_PLANS', {
            detail: ${JSON.stringify(formattedPlans)}
          })
        );
      })();
      true;
    `);
  }, [location, packages]);

  const handleMessage = async (event) => {
    try {
      const data = JSON.parse(event.nativeEvent.data);

      if (data.type === "LOGOUT") {
        try {
          const messaging = getMessaging();
          await deleteToken(messaging);
          setFcmToken(await getToken(messaging));
        } catch (e) {
          console.log("Logout token reset failed:", e.message);
        }
        return;
      }

      if (data.type === "BUY_SUBSCRIPTION") {
        const {
          productId,
          user_id,
          plan_name,
          user_type,
          plan_id,
        } = data;

        const pkg = packages.find(p => p.product.identifier === productId);

        if (!pkg) {
          Alert.alert("Error", "Plan not found on App Store");
          return;
        }

        const success = await purchasePackage(pkg);

        if (success) {
          try {
            const response = await fetch("https://landnest.net:81/verify-ios-purchase/", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                user_id: user_id,
                plan_id: plan_id,
                plan_name: plan_name,
                user_type: user_type,
              }),
            });

            const result = await response.json();
            console.log("Saved Response:", result);

            if (response.ok) {
              webviewRef.current.injectJavaScript(`
                window.dispatchEvent(new CustomEvent('SUBSCRIPTION_ACTIVATED', {
                  detail: { plan_name: '${plan_name}', user_type: '${user_type}' }
                }));
                true;
              `);
            } else {
              Alert.alert("Warning", "Purchased but saving failed. Contact support.");
            }
          } catch (err) {
            console.log("API Error:", err);
            Alert.alert("Warning", "Purchased but server sync failed.");
          }
        }
      }
    } catch (e) {
      console.log("Message error:", e.message);
    }
  };

  if (!showWebApp) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <StatusBar barStyle="dark-content" backgroundColor="#ffffff" />

        <View style={styles.welcomeContainer}>
          <Text style={styles.title}>PropertyPincoder</Text>
          <Text style={styles.subtitle}>
            Buy, Sell & Rent Properties Easily
          </Text>

          <TouchableOpacity
            style={styles.button}
            onPress={() => {
              showWebAppRef.current = true;
              setShowWebApp(true);
            }}
          >
            <Text style={styles.buttonText}>Continue to App</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor="#ffffff" />

      <WebView
        ref={webviewRef}
        source={{ uri: WEBSITE_URL + startPathRef.current }}

        originWhitelist={["*"]}
        setSupportMultipleWindows={false}

        sharedCookiesEnabled={true}
        thirdPartyCookiesEnabled={true}
        cacheEnabled={true}
        incognito={false}

        onShouldStartLoadWithRequest={(request) => {
          const url = request.url;

          if (url.startsWith("https://app.propertypincoder.com/")) return true;
          if (url.startsWith("https://api.razorpay.com")) return true;
          if (url.includes("razorpay")) return true;
          if (url.startsWith("https://www.apple.com/legal/internet-services/itunes/dev/stdeula/")) return true;
          if (url.startsWith("https://propertypincoder.com/privacy-policy")) return true;

          if (
            url.startsWith("tel:") ||
            url.startsWith("mailto:") ||
            url.startsWith("geo:") ||
            url.includes("maps.apple.com") ||
            url.includes("google.com/maps")
          ) {
            Linking.openURL(url);
            return false;
          }

          return false;
        }}

        onOpenWindow={(event) => {
          const url = event?.nativeEvent?.targetUrl;
          if (url) {
            Linking.openURL(url);
          }
        }}

        scalesPageToFit={false}
        bounces={false}
        showsHorizontalScrollIndicator={false}
        showsVerticalScrollIndicator={false}
        allowsBackForwardNavigationGestures={true}

        onNavigationStateChange={(navState) =>
          setCanGoBack(navState.canGoBack)
        }

        onLoadStart={() => {
          setWebViewLoaded(false);
          webViewLoadedRef.current = false;
        }}
        onLoadEnd={() => {
          onLoadEnd();
          setWebViewLoaded(true);
          webViewLoadedRef.current = true;

          // 🆕 First WebView load = treat as app opened.
          // Small delay lets React app finish mounting its listener.
          setTimeout(() => notifyWebAppOpened("initial-load"), 300);
        }}
        onMessage={handleMessage}

        javaScriptEnabled={true}
        domStorageEnabled={true}
        startInLoadingState={true}

        style={styles.webview}
      />
    </SafeAreaView>
  );
}

/* =========================
   🎨 STYLES
========================= */
const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#ffffff",
    paddingTop:
      Platform.OS === "android" ? Constants.statusBarHeight : 0,
  },
  webview: {
    flex: 1,
  },
  welcomeContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },
  title: {
    fontSize: 28,
    fontWeight: "bold",
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 16,
    textAlign: "center",
    marginBottom: 30,
    color: "#555",
  },
  button: {
    backgroundColor: "#000",
    paddingVertical: 14,
    paddingHorizontal: 30,
    borderRadius: 8,
  },
  buttonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },
});

