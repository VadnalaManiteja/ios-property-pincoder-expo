// // Get this from RevenueCat Dashboard → App Settings → API Keys
// export const REVENUECAT_API_KEY = "appl_OPovvqXYOPCheaHnkqbHuraZOWU";

// // Must match your Entitlement ID in RevenueCat dashboard
// export const ENTITLEMENT_ID = "Subscription_App"; // whatever you named your entitlement

// // Must match exactly what's in App Store Connect
// export const PRODUCT_IDS = {
//   ONE_MONTH:   "com.iiiqbestexpo.SubscriptionApp.1month",
//   THREE_MONTH: "com.iiiqbestexpo.SubscriptionApp.3month",
// };

// // ⚠️ Use YOUR offering, not "default"
// export const OFFERING_ID = "default"; // ← matches your RevenueCat offering  







// revenuecat.js for Subscrption Test app

// import { Platform } from "react-native";

// export const REVENUECAT_API_KEY =
//   Platform.OS === "ios"
//     ? "appl_OPovvqXYOPCheaHnkqbHuraZOWU"
//     : "goog_SOhwxVOHyeCjxadVfIrITqTHMrd";

// export const ENTITLEMENT_ID = "Subscription_App";

// export const OFFERING_ID = "default";



//revenuecat.js for Main App

import { Platform } from "react-native";

export const REVENUECAT_API_KEY =
  Platform.OS === "ios"
    ? "appl_rtTiLDPJxGhOLLnUFkwDFBbXXak"
    : "goog_SOhwxVOHyeCjxadVfIrITqTHMrd";

export const ENTITLEMENT_ID = "Property_Pincoder";

export const OFFERING_ID = "default";