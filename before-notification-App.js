import * as Location from "expo-location";
import { useEffect, useRef, useState, useCallback } from "react";
import {
  Alert,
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

export default function App() {
  const webviewRef = useRef(null);

    const { packages, purchasePackage } = useSubscription();

  const [location, setLocation] = useState(null);
  const [canGoBack, setCanGoBack] = useState(false);
  const [showWebApp, setShowWebApp] = useState(false);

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
      // ✅ Viewport fix (your existing code)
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

      // ✅ Location (your existing)
      window.dispatchEvent(
        new CustomEvent('locationFromApp', {
          detail: {
            latitude: ${location?.coords?.latitude || null},
            longitude: ${location?.coords?.longitude || null}
          }
        })
      );

      // ✅ iOS detection
      window.isIOSApp = ${Platform.OS === "ios"};

      // ✅ Apple plans
      window.dispatchEvent(
        new CustomEvent('APPLE_PLANS', {
          detail: ${JSON.stringify(formattedPlans)}
        })
      );
    })();
    true;
  `);
}, [location, packages]);

  // Expo App.js
// UPDATED handleMessage() function

const handleMessage = async (event) => {
  try {
    const data = JSON.parse(event.nativeEvent.data);

    if (data.type === "BUY_SUBSCRIPTION") {
      const {
        productId,
        user_id,
        plan_name,    // ✅ now destructured
        user_type,    // ✅ now destructured
        plan_id,      // ✅ now destructured
      } = data;

      const pkg = packages.find(p => p.product.identifier === productId);

      if (!pkg) {
        Alert.alert("Error", "Plan not found on App Store");
        return;
      }

      // Opens Apple's native payment sheet
      const success = await purchasePackage(pkg);

      if (success) {
        try {
          // ✅ Save properly into sub_user table via Django
          const response = await fetch("https://landnest.net:81/verify-ios-purchase/", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              user_id: user_id,
              plan_id: plan_id,
              plan_name: plan_name,    // ✅ your DB plan name e.g. "6 Months"
              user_type: user_type,    // ✅ actual user type e.g. "Agent"
            }),
          });

          const result = await response.json();
          console.log("Saved Response:", result);

          if (response.ok) {
            // ✅ Tell WebView it worked — triggers SUBSCRIPTION_ACTIVATED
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

  /* =========================
     🔵 NATIVE WELCOME SCREEN
  ========================= */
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
            onPress={() => setShowWebApp(true)}
          >
            <Text style={styles.buttonText}>Continue to App</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  /* =========================
     🔵 WEBVIEW (MAIN APP)
  ========================= */
  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor="#ffffff" />

     <WebView
  ref={webviewRef}
  source={{ uri: "https://app.propertypincoder.com/" }}

  originWhitelist={["*"]}
  setSupportMultipleWindows={false}

  // ⭐ ADD THESE
  sharedCookiesEnabled={true}
  thirdPartyCookiesEnabled={true}
  cacheEnabled={true}
  incognito={false}

  onShouldStartLoadWithRequest={(request) => {
    const url = request.url;

    if (url.startsWith("https://app.propertypincoder.com/")) {
      return true;
    }

    if (url.startsWith("https://api.razorpay.com")) {
      return true;
    }

    if (url.includes("razorpay")) {
      return true;
    }

    if (
      url.startsWith(
        "https://www.apple.com/legal/internet-services/itunes/dev/stdeula/"
      )
    ) {
      return true;
    }

    if (
      url.startsWith(
        "https://propertypincoder.com/privacy-policy"
      )
    ) {
      return true;
    }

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

  onLoadEnd={onLoadEnd}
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
