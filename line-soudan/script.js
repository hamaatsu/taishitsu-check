document.addEventListener("DOMContentLoaded", () => {
  const btn = document.getElementById("sendToLineButton");

  if (!btn) return;

  // ▼▼▼ 妊娠・授乳欄：性別が男性のときは非表示にする ▼▼▼
  const genderSelect = document.getElementById("userGender");
  const pregnancyGroup = document.getElementById("pregnancyGroup");
  const pregnancyChecks = Array.prototype.slice.call(document.querySelectorAll(".pregnancy-check"));

  // ▼▼▼ 相談したい症状の分類：選んだ分類の質問だけを出す（2026-11-29 最初の問診→症状別に聞く） ▼▼▼
  const catChecks = Array.prototype.slice.call(document.querySelectorAll(".cat-check"));
  const groupSections = Array.prototype.slice.call(document.querySelectorAll(".group-section"));
  const showGroups = () => {
    const on = catChecks.filter(c => c.checked).map(c => c.value);
    groupSections.forEach(sec => {
      sec.style.display = on.indexOf(sec.getAttribute("data-group")) >= 0 ? "" : "none";
    });
  };
  catChecks.forEach(c => c.addEventListener("change", showGroups));

  if (genderSelect && pregnancyGroup) {
    const togglePregnancy = () => {
      const hide = genderSelect.value === "男性";
      pregnancyGroup.style.display = hide ? "none" : "";
      if (hide) pregnancyChecks.forEach(c => { c.checked = false; });
      // 婦人科の分類も男性のときは出さない
      Array.prototype.slice.call(document.querySelectorAll('[data-female-only="1"]')).forEach(lb => {
        // 🔴 .pregnancy-item は display:flex !important なので、ふつうの style.display では消えない
        if (hide) { lb.style.setProperty("display", "none", "important"); } else { lb.style.removeProperty("display"); }
        const c = lb.querySelector("input");
        if (hide && c) c.checked = false;
      });
      showGroups();
    };
    genderSelect.addEventListener("change", togglePregnancy);
    togglePregnancy();
  }
  showGroups();

  // ▼▼▼ 妊娠・授乳欄：「いずれも該当しない」と他の項目は同時に選べない ▼▼▼
  const pregnancyNone = document.getElementById("pregnancyNone");
  if (pregnancyNone) {
    const others = pregnancyChecks.filter(c => c !== pregnancyNone);
    pregnancyNone.addEventListener("change", () => {
      if (pregnancyNone.checked) others.forEach(c => { c.checked = false; });
    });
    others.forEach(c => {
      c.addEventListener("change", () => {
        if (c.checked) pregnancyNone.checked = false;
      });
    });
  }

  // ▼▼▼ 何で知ったか：「その他」を選んだときだけ記入欄を出す ▼▼▼
  const sourceRadios = Array.prototype.slice.call(document.querySelectorAll(".source-radio"));
  const sourceOther = document.getElementById("sourceOther");
  if (sourceOther) {
    sourceRadios.forEach(r => r.addEventListener("change", () => {
      const other = document.getElementById("sourceOtherRadio");
      sourceOther.style.display = (other && other.checked) ? "" : "none";
    }));
  }

  btn.addEventListener("click", (e) => {
    e.preventDefault();

    // ▼▼▼ 0. 同意チェック（必須・未チェックなら送信しない） ▼▼▼
    const agree = document.getElementById("agreeCheck");
    if (agree && !agree.checked) {
      alert("「上記の内容に同意します（必須）」にチェックを入れてください。");
      agree.focus();
      return;
    }

    // ▼▼▼ 0-2. お名前・ふりがな（必須・未入力なら送信しない） ▼▼▼
    const nameInput = document.getElementById("userName");
    if (nameInput && !nameInput.value.trim()) {
      alert("お名前をご入力ください。");
      nameInput.focus();
      return;
    }

    const kanaInput = document.getElementById("userKana");
    if (kanaInput && !kanaInput.value.trim()) {
      alert("ふりがなをご入力ください。");
      kanaInput.focus();
      return;
    }

    // ▼▼▼ 0-3. 困っている症状（必須・未入力なら送信しない） ▼▼▼
    const symptomInput = document.getElementById("userSymptom");
    if (symptomInput && !symptomInput.value.trim()) {
      alert("いま一番困っている症状をご入力ください。はっきりしない場合は、その旨をお書きいただいて大丈夫です。");
      symptomInput.focus();
      return;
    }

    // ▼▼▼ 0-3b. 相談したい症状の分類（必須・1つ以上） ▼▼▼
    const catPicked = catChecks.filter(c => c.checked);
    if (catChecks.length && catPicked.length === 0) {
      alert("相談したい症状の分類を1つ以上お選びください。あてはまるものがない場合は「その他」をお選びください。");
      document.getElementById("categoryGroup").scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }

    // ▼▼▼ 0-4. 妊娠・授乳（必須・女性のみ表示） ▼▼▼
    const pregnancyShown = pregnancyGroup && pregnancyGroup.style.display !== "none";
    const pregnancySelected = pregnancyChecks.filter(c => c.checked).map(c => c.value);
    if (pregnancyShown && pregnancySelected.length === 0) {
      alert("妊娠・授乳についてご回答ください。あてはまるものがない場合は「いずれも該当しない」をお選びください。");
      pregnancyGroup.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }

    // ▼▼▼ 0-5. 何で知ったか（必須） ▼▼▼
    const sourceChecked = sourceRadios.find(r => r.checked);
    if (sourceRadios.length && !sourceChecked) {
      alert("れいわ漢方薬局を何で知ったかをお選びください。");
      document.getElementById("sourceGroup").scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    let source = sourceChecked ? sourceChecked.value : "";
    if (source === "その他" && sourceOther && sourceOther.value.trim()) {
      source = `その他（${sourceOther.value.trim()}）`;
    }

    // ▼▼▼ 1. 基本情報の取得 ▼▼▼
    const name = nameInput ? nameInput.value.trim() : "";
    const kana = kanaInput ? kanaInput.value.trim() : "";
    const age = document.getElementById("userAge").value;
    const gender = document.getElementById("userGender").value;
    const pref = document.getElementById("userPref").value;
    const symptom = symptomInput ? symptomInput.value.trim() : "";
    const duration = document.getElementById("userDuration").value;
    const medicine = document.getElementById("userMedicine").value;
    const kampoHistory = document.getElementById("userKampoHistory").value;
    // ★追加：その他欄の取得
    const note = document.getElementById("userNote").value;

    // ▼▼▼ 2. 質問の答えを集める ▼▼▼
    // 🔴 2026-11-29 から形が変わった（正本＝clients/kampo/line/consultations/intake/_問診票テンプレ.md）
    //    3段階の項目＝「項目名：よくある／ときどき／ない」、あり・なしの項目＝「項目名+／項目名-」
    //    共通は【回答データ】、選んだ分類の質問は【症状別：分類名】に入れる
    const lineOf = (box) => {
      const out = [];
      box.querySelectorAll(".level-item").forEach(row => {
        const on = row.querySelector('input[type="radio"]:checked');
        out.push(`${row.getAttribute("data-name")}：${on ? on.value : "ない"}`);
      });
      box.querySelectorAll(".question-item").forEach(row => {
        const c = row.querySelector('input[type="checkbox"]');
        // 配信の写しで古いページ（data-name が無い）に当たっても、項目名を落とさない
        const nm = row.getAttribute("data-name") || (row.innerText || row.textContent || "").replace(/\s+/g, "");
        out.push(`${nm}${c && c.checked ? "+" : "-"}`);
      });
      box.querySelectorAll(".group-text").forEach(t => {
        out.push(`${t.getAttribute("data-key")}：${t.value.trim() || "なし"}`);
      });
      return out;
    };
    let symptomList = [];
    document.querySelectorAll(".common-section").forEach(sec => { symptomList = symptomList.concat(lineOf(sec)); });
    const groupBlocks = [];
    groupSections.forEach(sec => {
      if (sec.style.display === "none") return;
      groupBlocks.push(`【症状別：${sec.getAttribute("data-label")}】\n${lineOf(sec).join("\n")}`);
    });
    const catLabels = catPicked.map(c => c.getAttribute("data-label") || c.value);

    // ▼▼▼ 3. LINEに送る文章を作成 ▼▼▼
    // 男性で妊娠・授乳欄を出していない場合は、その行ごと送らない
    const pregnancyLine = pregnancyShown ? `\n妊娠・授乳：${pregnancySelected.join("・")}` : "";

    const messageText = `【基本情報】
お名前：${name || "未入力"}
ふりがな：${kana || "未入力"}
年齢：${age || "未入力"}歳
性別：${gender || "未入力"}
地域：${pref || "未入力"}
困っている症状：${symptom || "なし"}
相談したい症状の分類：${catLabels.join("、") || "未回答"}
いつから：${duration || "不明"}
服用薬：${medicine || "なし"}
これまでに飲んだ漢方薬：${kampoHistory || "なし"}${pregnancyLine}
知ったきっかけ：${source || "未回答"}

【その他】
${note || "なし"}

【回答データ】
${symptomList.join('\n')}
${groupBlocks.length ? "\n" + groupBlocks.join("\n\n") + "\n" : ""}
この内容で漢方相談をお願いします。`;

    // ▼▼▼ 4. LINEを起動する ▼▼▼
    const yourLineId = "@281clqmv"; 
    const encodedMsg = encodeURIComponent(messageText);
    
    window.location.href = `https://line.me/R/oaMessage/${yourLineId}/?${encodedMsg}`;
  });
});