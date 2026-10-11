document.addEventListener("DOMContentLoaded", () => {
  const btn = document.getElementById("sendToLineButton");

  if (!btn) return;

  // ▼▼▼ 妊娠・授乳欄：性別が男性のときは非表示にする ▼▼▼
  const genderSelect = document.getElementById("userGender");
  const pregnancyGroup = document.getElementById("pregnancyGroup");
  const pregnancyChecks = Array.prototype.slice.call(document.querySelectorAll(".pregnancy-check"));

  if (genderSelect && pregnancyGroup) {
    const togglePregnancy = () => {
      const hide = genderSelect.value === "男性";
      pregnancyGroup.style.display = hide ? "none" : "";
      if (hide) pregnancyChecks.forEach(c => { c.checked = false; });
    };
    genderSelect.addEventListener("change", togglePregnancy);
    togglePregnancy();
  }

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

    // ▼▼▼ 2. 全ての質問項目を取得して処理 ▼▼▼
    const allQuestions = document.querySelectorAll('.question-item input[type="checkbox"]');
    
    let symptomList = [];

    allQuestions.forEach(input => {
      let text = input.parentElement.innerText || input.parentElement.textContent;
      text = text.replace(/[\n\r]+|^\s+|\s+$/g, ''); 

      // チェックがあれば「+」、なければ「-」
      const mark = input.checked ? "+" : "-";
      symptomList.push(`${text}${mark}`);
    });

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
いつから：${duration || "不明"}
服用薬：${medicine || "なし"}
これまでに飲んだ漢方薬：${kampoHistory || "なし"}${pregnancyLine}
知ったきっかけ：${source || "未回答"}

【その他】
${note || "なし"}

【回答データ】
${symptomList.join('\n')}

この内容で漢方相談をお願いします。`;

    // ▼▼▼ 4. LINEを起動する ▼▼▼
    const yourLineId = "@281clqmv"; 
    const encodedMsg = encodeURIComponent(messageText);
    
    window.location.href = `https://line.me/R/oaMessage/${yourLineId}/?${encodedMsg}`;
  });
});