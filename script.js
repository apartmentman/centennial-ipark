/* =========================================================================
   광주 센테니얼 아이파크 오피스텔 · script.js
   - 상단바 스크롤 상태 / 섹션 등장 애니메이션
   - 평면 타입 탭
   - 방문예약 폼 검증 · 전송(FormSubmit) · 결과 모달
   ========================================================================= */
(function () {
  "use strict";

  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };

  /* ---------- 1. 헤더 스크롤 ---------- */
  var hdr = $("#hdr");
  var onScroll = function () {
    document.body.classList.toggle("scrolled", window.scrollY > 90);
    if (hdr) hdr.classList.toggle("solid", window.scrollY > 90);
  };
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  /* ---------- 2. 등장 애니메이션 ---------- */
  var rvs = $$(".rv");
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          e.target.classList.add("in");
          io.unobserve(e.target);
        }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    rvs.forEach(function (el) { io.observe(el); });
  } else {
    rvs.forEach(function (el) { el.classList.add("in"); });
  }

  /* ---------- 3. 평면 탭 ---------- */
  var tabs = $$(".tab");
  var panels = { t79: $("#p79"), t69: $("#p69") };
  function selectTab(tab) {
    tabs.forEach(function (t) {
      var on = t === tab;
      t.setAttribute("aria-selected", on ? "true" : "false");
      t.tabIndex = on ? 0 : -1;
      var p = panels[t.id];
      if (p) p.hidden = !on;
    });
    // 패널 내부 이미지 지연 로딩 해제
    var panel = panels[tab.id];
    if (panel) $$("img", panel).forEach(function (img) { img.loading = "eager"; });
  }
  tabs.forEach(function (t, i) {
    t.addEventListener("click", function () { selectTab(t); });
    t.addEventListener("keydown", function (e) {
      if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
      e.preventDefault();
      var next = tabs[(i + (e.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length];
      next.focus();
      selectTab(next);
    });
  });

  /* ---------- 4. 예약 폼 ---------- */
  var TEL_DISPLAY = "1800-6589";
  var FORMSUBMIT_EMAIL = "realnest@naver.com";
  var ENDPOINT = "https://script.google.com/macros/s/AKfycbyAYxWrnKOfKm80mg0H-g2mHyw7LARbAmCsqJEgHjDoFHV6Yhil_04QSLHeY1WFv7UA6g/exec";

  var form = $("#reservationForm");
  var submitBtn = $("#submitBtn");

  // 연락처 자동 하이픈
  var phone = $("#rPhone");
  if (phone) {
    phone.addEventListener("input", function () {
      var v = phone.value.replace(/[^0-9]/g, "").slice(0, 11);
      if (v.length < 4) phone.value = v;
      else if (v.length < 7) phone.value = v.slice(0, 3) + "-" + v.slice(3);
      else if (v.length < 11) phone.value = v.slice(0, 3) + "-" + v.slice(3, 6) + "-" + v.slice(6);
      else phone.value = v.slice(0, 3) + "-" + v.slice(3, 7) + "-" + v.slice(7);
    });
  }

  function fldOf(name) { return $('[data-err="' + name + '"]'); }
  function setErr(name, on) {
    var el = fldOf(name);
    if (!el) return;
    var fld = el.closest(".fld");
    if (fld) fld.classList.toggle("invalid", !!on);
  }
  function clearErrs() {
    ["name", "phone", "type", "consent"].forEach(function (n) { setErr(n, false); });
  }

  function collect() {
    var fd = new FormData(form);
    return {
      name: (fd.get("name") || "").toString().trim(),
      phone: (fd.get("phone") || "").toString().trim(),
      unitType: (fd.get("unitType") || "").toString().trim(),
      message: (fd.get("message") || "").toString().trim(),
      consent: fd.get("consent") ? "동의" : "미동의"
    };
  }

  function validate(d) {
    var ok = true;
    clearErrs();
    if (d.name.length < 2) { setErr("name", true); ok = false; }
    if (!/^01[016789]-?\d{3,4}-?\d{4}$/.test(d.phone.replace(/\s/g, ""))) { setErr("phone", true); ok = false; }
    if (!d.unitType) { setErr("type", true); ok = false; }
    if (d.consent !== "동의") { setErr("consent", true); ok = false; }
    if (!ok) {
      var first = $(".fld.invalid");
      if (first) {
        var y = first.getBoundingClientRect().top + window.scrollY - 120;
        window.scrollTo({ top: y, behavior: "smooth" });
        var inp = $("input:not([type=radio]):not([type=checkbox]), textarea", first);
        if (inp) setTimeout(function () { inp.focus({ preventScroll: true }); }, 320);
      }
    }
    return ok;
  }

  /* ---------- 5. 모달 ---------- */
  var modal = $("#modal");
  var mBox = $("#modalBox");
  var mTitle = $("#mTitle");
  var mBody = $("#mBody");
  var mNo = $("#mNo");
  var mRows = $("#mRows");
  var lastFocus = null;

  function openModal(o) {
    lastFocus = document.activeElement;
    mBox.classList.toggle("fail", !o.ok);
    mTitle.textContent = o.title;
    mBody.textContent = o.body || "";
    mNo.textContent = o.no || "";
    if (o.rows && o.rows.length) {
      mRows.hidden = false;
      mRows.innerHTML = o.rows.map(function (r) {
        return "<div><dt>" + r[0] + "</dt><dd>" + String(r[1]).replace(/</g, "&lt;") + "</dd></div>";
      }).join("");
    } else {
      mRows.hidden = true;
      mRows.innerHTML = "";
    }
    modal.classList.add("open");
    modal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    var btn = $(".mbtn", modal);
    if (btn) btn.focus();
  }
  function closeModal() {
    modal.classList.remove("open");
    modal.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
    if (lastFocus) lastFocus.focus({ preventScroll: true });
  }
  $$("[data-close]").forEach(function (el) { el.addEventListener("click", closeModal); });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && modal.classList.contains("open")) closeModal();
  });

  /* ---------- 6. 개인정보 내용 보기 ---------- */
  var more = $("#consentMore");
  var body = $("#consentBody");
  if (more && body) {
    more.addEventListener("click", function () {
      var open = body.classList.toggle("open");
      more.setAttribute("aria-expanded", open ? "true" : "false");
      more.textContent = open ? "접기" : "내용 보기";
    });
  }

  /* ---------- 7. 전송 ---------- */
  if (form) {
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var d = collect();
      if (!validate(d)) return;

      submitBtn.disabled = true;
      var label = submitBtn.querySelector("span");
      if (label) label.textContent = "접수 중입니다";

      var payload = {
        _subject: "광주 센테니얼 아이파크 방문예약 · " + d.name,
        _template: "table",
        성함: d.name,
        연락처: d.phone,
        관심타입: d.unitType,
        문의사항: d.message || "-",
        개인정보동의: d.consent,
        접수페이지: "centennial-ipark"
      };

      fetch(ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(payload)
      }).then(function (res) {
        if (!res.ok) throw new Error("HTTP " + res.status);
        return res.text().then(function (raw) {
          var data = null;
          try { data = raw ? JSON.parse(raw) : null; } catch (err) { data = null; }
          if (!data || (data.success !== true && data.success !== "true")) throw new Error("SUCCESS_FALSE");
          return data;
        });
      }).then(function () {
        openModal({
          ok: true,
          title: "방문예약이 접수되었습니다",
          body: d.name + "님, 사전 방문예약 신청이 정상 접수되었습니다.\n담당자가 확인 후 순차적으로 연락드립니다.",
          no: "",
          rows: [
            ["성함", d.name],
            ["연락처", d.phone],
            ["관심 타입", d.unitType]
          ]
        });
        form.reset();
        clearErrs();
      }).catch(function () {
        openModal({
          ok: false,
          title: "접수가 완료되지 않았습니다",
          body: "네트워크 또는 접수 서버 문제로 신청이 전달되지 않았습니다.\n번거로우시더라도 대표번호 " + TEL_DISPLAY + "로 전화 주시면 바로 예약을 도와드립니다.",
          no: "",
          rows: [
            ["성함", d.name],
            ["연락처", d.phone],
            ["관심 타입", d.unitType]
          ]
        });
      }).finally(function () {
        submitBtn.disabled = false;
        if (label) label.textContent = "사전 방문예약 신청하기";
      });
    });
  }

  /* ---------- 8. 현재 연도 표기 ---------- */
  var copy = $(".foot-copy");
  if (copy) {
    copy.textContent = copy.textContent.replace("2026", String(new Date().getFullYear()));
  }
})();
