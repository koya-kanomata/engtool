import type { ComponentType } from "react";
export const siteName = import.meta.env.VITE_SITE_NAME || "Engineer Tools";
// DB側が公開済みでも、画面の実装が登録されるまでリンクを作らない。
export const screens = new Map<string, ComponentType>();
import { Cidr } from "../features/network/Cidr";
import { Overlap } from "../features/network/Overlap";
import { MyIp } from "../features/network/MyIp";
import { HttpHeaders } from "../features/network/HttpHeaders";
import { DnsLookup } from "../features/network/DnsLookup";
import { Whois } from "../features/network/Whois";
import { JsonPage, Base64Page } from "../features/converter/Convert";
screens
  .set("my-ip", MyIp)
  .set("http-headers", HttpHeaders)
  .set("dns-lookup", DnsLookup)
  .set("whois", Whois)
  .set("cidr", Cidr)
  .set("ip-overlap", Overlap)
  .set("json", JsonPage)
  .set("base64", Base64Page);
import { utilities } from "../features/utilities/Utility";
for (const [slug, screen] of utilities) screens.set(slug, screen);
