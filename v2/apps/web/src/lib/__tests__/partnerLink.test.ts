import { describe, expect, it } from "vitest";
import { readMapLink, readPartnerLink } from "../partnerLink";

describe("رابطُ الشريك", () => {
  it.each([
    ["https://x.com/adeeb", "حسابهم على إكس"],
    ["https://twitter.com/adeeb", "حسابهم على إكس"],
    ["www.instagram.com/adeeb", "حسابهم على إنستغرام"],
    ["https://sa.linkedin.com/company/adeeb", "حسابهم على لينكدإن"],
    ["vm.tiktok.com/abc", "حسابهم على تيك توك"],
    ["snapchat.com/add/adeeb", "حسابهم على سناب شات"],
    ["https://youtu.be/abc", "قناتهم على يوتيوب"],
    ["https://adeeb.club", "موقعهم الإلكتروني"],
    ["https://netflix.com", "موقعهم الإلكتروني"],
    ["https://instagram.com.example.org", "موقعهم الإلكتروني"],
  ])("%s", (raw, label) => expect(readPartnerLink(raw)?.label).toBe(label));

  it("يُكمل ما نقص منه https", () => {
    expect(readPartnerLink("  instagram.com/adeeb ")?.href).toBe("https://instagram.com/adeeb");
    expect(readPartnerLink("http://adeeb.club/a")?.href).toBe("http://adeeb.club/a");
  });

  it.each(["", null, "@adeeb", "adeeb", "https://", "javascript:alert(1)", "mailto:a@b.com", "adeeb club.com", "ftp://a.com"])("لا يقبل %s", (raw) => expect(readPartnerLink(raw)).toBeNull());
});

describe("مكانُ الشريك على الخريطة", () => {
  it.each(["https://maps.app.goo.gl/AbC1", "maps.google.com/?q=1,2", "https://www.google.com/maps/place/x", "https://www.google.com.sa/maps?q=x", "https://goo.gl/maps/x", "https://maps.apple.com/?ll=1,2", "https://maps.apple/p/x"])("يعرف %s", (raw) => expect(readMapLink(raw)).not.toBeNull());
  it.each(["", "https://google.com", "https://google.com/search?q=maps", "https://instagram.com/maps", "https://maps.example.com", "https://google.com.evil.org/maps"])("لا يقبل %s", (raw) => expect(readMapLink(raw)).toBeNull());
});
