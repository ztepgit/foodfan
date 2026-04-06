"use client";

import { motion } from "framer-motion";
import { Card, CardContent } from "@/src/components/ui/card";
import { Badge } from "@/src/components/ui/badge";
import { ExternalLink } from "lucide-react";
import { useI18n } from "@/src/i18n/context";

interface NativeAdProps {
  variant?: "sidebar" | "inline";
}

// Sample ad data - in production this would come from an ad network
const SAMPLE_ADS = [
  {
    id: "1",
    title: "Hungry? Get 20% Off",
    description: "First order on FoodieApp. Use code: MAGIC20",
    image: "https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=200&h=120&fit=crop",
    cta: "Order Now",
    sponsor: "FoodieApp",
  },
  {
    id: "2", 
    title: "Premium Kitchen Gear",
    description: "Chef-quality cookware for home cooks",
    image: "https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?w=200&h=120&fit=crop",
    cta: "Shop Now",
    sponsor: "ChefStore",
  },
  {
    id: "3",
    title: "Learn to Cook",
    description: "Master 100+ recipes with video tutorials",
    image: "https://images.unsplash.com/photo-1556910103-1c02745aae4d?w=200&h=120&fit=crop",
    cta: "Start Free",
    sponsor: "CookClass",
  },
];

export function NativeAdCard({ variant = "sidebar" }: NativeAdProps) {
  const { t } = useI18n();
  // Rotate ads based on time
  const adIndex = Math.floor(Date.now() / 60000) % SAMPLE_ADS.length;
  const ad = SAMPLE_ADS[adIndex];

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      <Card className="overflow-hidden border-dashed border-border/50 bg-gradient-to-br from-card to-muted/30">
        <CardContent className="p-0">
          {/* Ad label - always visible for transparency */}
          <div className="flex items-center justify-between px-3 py-1.5 bg-muted/50">
            <Badge variant="outline" className="text-[10px] font-normal text-muted-foreground border-muted-foreground/30">
              {t("ad.sponsored")}
            </Badge>
            <span className="text-[10px] text-muted-foreground">{ad.sponsor}</span>
          </div>
          
          <a 
            href="#" 
            className="block group"
            onClick={(e) => e.preventDefault()}
          >
            {/* Ad image */}
            <div className="relative h-24 overflow-hidden">
              <img
                src={ad.image}
                alt={ad.title}
                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
              <div className="absolute bottom-2 left-3 right-3">
                <h4 className="text-white text-sm font-semibold leading-tight">
                  {ad.title}
                </h4>
              </div>
            </div>
            
            {/* Ad content */}
            <div className="p-3">
              <p className="text-xs text-muted-foreground mb-2 line-clamp-2">
                {ad.description}
              </p>
              <div className="flex items-center gap-1 text-xs font-medium text-primary group-hover:underline">
                {ad.cta}
                <ExternalLink className="h-3 w-3" />
              </div>
            </div>
          </a>
        </CardContent>
      </Card>
    </motion.div>
  );
}
