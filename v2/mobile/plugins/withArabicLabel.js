// اسمُ التطبيق تحت أيقونته «أَدِيب» بالعربيّة، واسمُ المشروع الأصليّ لاتينيّ «Adeeb».
// السببُ: Xcode يشتقّ اسمَ الهدف من `name`، والاسمُ العربيّ يُحوَّل حروفًا لاتينيّةً بطريقتين
// مختلفتين فيفشل البناء («Could not find target 'aadeyb'»، 2026-12-07). فيبقى `name` لاتينيًّا،
// ويُكتب الاسمُ الظاهر هنا لأندرويد، وفي `CFBundleDisplayName` لآيفون (app.json).
const { withStringsXml, AndroidConfig } = require("expo/config-plugins");

module.exports = function withArabicLabel(config, { label }) {
  return withStringsXml(config, (cfg) => {
    cfg.modResults = AndroidConfig.Strings.setStringItem(
      [{ $: { name: "app_name", translatable: "false" }, _: label }],
      cfg.modResults
    );
    return cfg;
  });
};
