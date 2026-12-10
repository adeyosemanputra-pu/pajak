"use client";

import { useEffect } from "react";
import { trackClientActivity } from "@/lib/client-logger";

interface ActivityTrackerProps {
  pageName: string;
}

export default function ActivityTracker({ pageName }: ActivityTrackerProps) {
  useEffect(() => {
    trackClientActivity("PAGE_VIEW", {
      pageName,
      referrer: document.referrer || "direct",
    });
  }, [pageName]);

  return null;
}
