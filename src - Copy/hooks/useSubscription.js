import { useEffect, useState } from "react";
import Purchases from "react-native-purchases";
import {
  REVENUECAT_API_KEY,
  ENTITLEMENT_ID,
  OFFERING_ID,
} from "../config/revenuecat";

export function useSubscription() {
  const [packages, setPackages] = useState([]);
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    init();
  }, []);

  async function init() {
    try {
      // Configure RevenueCat
      Purchases.configure({ apiKey: REVENUECAT_API_KEY });

      await loadOfferings();
      await checkSubscription();
    } catch (e) {
      console.log("❌ Init error:", e.message);
      setIsLoading(false);
    }
  }

  async function loadOfferings() {
    try {
      const offerings = await Purchases.getOfferings();
      const offering = offerings.all[OFFERING_ID] || offerings.current;

      const pkgs = offering?.availablePackages || [];

      console.log("📦 Packages:", pkgs.length);

      setPackages(pkgs);
    } catch (e) {
      console.log("❌ Offerings error:", e.message);
    }
  }

  async function checkSubscription() {
    try {
      const info = await Purchases.getCustomerInfo();
      const active = info.entitlements.active[ENTITLEMENT_ID];

      console.log("🎟️ Subscribed:", !!active);

      setIsSubscribed(!!active);
      setIsLoading(false);
    } catch (e) {
      console.log("❌ Subscription check error:", e.message);
    }
  }

  async function purchasePackage(pkg) {
    try {
      const { customerInfo } = await Purchases.purchasePackage(pkg);
      const active = customerInfo.entitlements.active[ENTITLEMENT_ID];

      console.log("💳 Purchase:", !!active);

      setIsSubscribed(!!active);
      return !!active;
    } catch (e) {
      if (!e.userCancelled) {
        console.log("❌ Purchase error:", e.message);
      }
      return false;
    }
  }

  return {
    packages,
    isSubscribed,
    isLoading,
    purchasePackage,
  };
}