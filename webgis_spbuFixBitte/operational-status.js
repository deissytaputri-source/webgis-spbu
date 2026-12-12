(function (global) {
  "use strict";

  function getSchedule(properties) {
    var source = properties || {};
    return String(source.jam_operasional || source.jam_operas || "");
  }

  function formatMinutes(minutes) {
    if (minutes < 60) return minutes + " menit";
    var hours = Math.floor(minutes / 60);
    var remainder = minutes % 60;
    return hours + " jam" + (remainder ? " " + remainder + " menit" : "");
  }

  function calculate(schedule, now) {
    var result = { status: "Tidak ada data", info: "", is24: false };
    var text = String(schedule || "");
    if (!text) return result;

    if (text.toLowerCase().indexOf("tutup") !== -1) {
      result.status = "Tutup";
      result.info = "Tutup sementara";
      return result;
    }

    var match = text.match(/(\d{1,2})[.:](\d{2})\s*-\s*(\d{1,2})[.:](\d{2})/);
    if (!match) return result;

    var opening = Number(match[1]) * 60 + Number(match[2]);
    var closing = Number(match[3]) * 60 + Number(match[4]);
    if (
      Number(match[1]) > 23 ||
      Number(match[2]) > 59 ||
      Number(match[3]) > 24 ||
      Number(match[4]) > 59 ||
      (Number(match[3]) === 24 && Number(match[4]) !== 0)
    ) {
      return result;
    }

    var instant = now || new Date();
    var currentMinutes = (instant.getUTCHours() * 60 + instant.getUTCMinutes() + 480) % 1440;

    if (opening === 0 && closing === 1440) {
      result.status = "Buka";
      result.is24 = true;
      result.info = "Buka 24 jam";
      return result;
    }

    var isOpen = closing > opening
      ? currentMinutes >= opening && currentMinutes < closing
      : currentMinutes >= opening || currentMinutes < closing;

    if (isOpen) {
      var untilClosing = ((closing % 1440) - currentMinutes + 1440) % 1440;
      result.status = "Buka";
      result.info = "Tutup " + formatMinutes(untilClosing) + " lagi";
    } else {
      var untilOpening = (opening - currentMinutes + 1440) % 1440;
      result.status = untilOpening <= 60 ? "Segera buka" : "Tutup";
      result.info = "Buka " + formatMinutes(untilOpening) + " lagi";
    }
    return result;
  }

  global.BanjarOperationalStatus = Object.freeze({
    getSchedule: getSchedule,
    calculate: calculate,
    forProperties: function (properties, now) {
      return calculate(getSchedule(properties), now);
    }
  });
})(window);
