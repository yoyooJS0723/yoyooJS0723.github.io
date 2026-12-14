
function helpf(m) {
    document.getElementById(`help${m}`).style.display = "flex";
};
function helpfu(m) {
    document.getElementById(`help${m}`).style.display = "none";
};
function showww(m) {
    for (let i = 1; i <= 6; i++) {
        if (m === i) {
            document.getElementById(`s${i}`).style.display = 'flex';
            document.getElementById(`f${i}`).style.backgroundColor = '#ffffff';
            document.getElementById(`f${i}`).style.color = '#000000';
        }
        else {
            document.getElementById(`s${i}`).style.display = 'none';
            document.getElementById(`f${i}`).style.backgroundColor = '#000000';
            document.getElementById(`f${i}`).style.color = '#ffffff';
        }
    }
};
document.getElementById("help").addEventListener("click", function () {
    for (let i = 5; i >= 0; i--) {
        if (i === 0) {
            helpf(0)
            break
        };
        if (document.getElementById(`s${i}`).style.display === 'flex') {
            helpf(i)
            break
        }
    };
});
for (let i = 1; i <= 6; i++) {
    document.getElementById(`f${i}`).addEventListener("click", () => showww(i));
};
for (let i = 0; i <= 5; i++) {
    document.getElementById(`help${i}`).addEventListener("click", () => helpfu(i));
};
// 監聽全網頁的鍵盤按下事件
window.addEventListener('keydown', function (event) {
    // 正在輸入框打字時不觸發快捷鍵
    const tag = document.activeElement.tagName.toLowerCase();
    if (tag === 'input' || tag === 'textarea') return;

    const keyMap = {
        '1': 'f1',
        '2': 'f2',
        '3': 'f3',
        '4': 'f4',
        '5': 'f5',
        '6': 'f6'
    };

    const targetBtnId = keyMap[event.key];
    if (targetBtnId) {
        const targetBtn = document.getElementById(targetBtnId);
        if (targetBtn) {
            event.preventDefault();
            targetBtn.click(); // 自動觸發上面綁定的 showww(i)
        }
    }
});


// 更新選擇的檔名
// 自動抓取網頁中所有的 <input type="file">
document.querySelectorAll('input[type="file"]').forEach((input) => {
    // 自動找到對應的 <label>
    const label = document.querySelector(`label[for="${input.id}"]`);
    if (!label) return;

    // 1. 自動記住按鈕原本的文字（例如「選擇第一個 PDF」）
    const defaultText = label.textContent;

    // 2. 自動綁定 change 事件，選完檔案就更新文字
    input.addEventListener('change', () => {
        if (input.files && input.files.length > 1) {
            label.textContent = `已選擇 ${input.files.length} 個檔案`;
        } else if (input.files && input.files.length === 1) {
            label.textContent = input.files[0].name;
        } else {
            label.textContent = defaultText;
        }
    });
});

// 第一項==========================================================================

async function mergePDFs() {
    // 檢查套件是否成功載入
    if (typeof PDFLib === 'undefined') {
        alert('PDFLib！！！');
        return;
    }

    const file1 = document.getElementById('pdf1').files[0];
    const file2 = document.getElementById('pdf2').files[0];

    if (!file1 || !file2) {
        alert('請先選擇兩個 PDF 檔案！');
        return;
    }

    try {
        const arrayBuffer1 = await file1.arrayBuffer();
        const arrayBuffer2 = await file2.arrayBuffer();

        const mergedPdf = await PDFLib.PDFDocument.create();

        const pdfDoc1 = await PDFLib.PDFDocument.load(arrayBuffer1, { ignoreEncryption: true });
        const pdfDoc2 = await PDFLib.PDFDocument.load(arrayBuffer2, { ignoreEncryption: true });

        const pages1 = await mergedPdf.copyPages(pdfDoc1, pdfDoc1.getPageIndices());
        pages1.forEach((page) => mergedPdf.addPage(page));

        const pages2 = await mergedPdf.copyPages(pdfDoc2, pdfDoc2.getPageIndices());
        pages2.forEach((page) => mergedPdf.addPage(page));

        const mergedPdfBytes = await mergedPdf.save();
        downloadBlob(mergedPdfBytes, 'merged_output.pdf', 'application/pdf');

    } catch (error) {
        console.error(error);
        alert('合併失敗！錯誤原因：' + error.message);
    }
}

function downloadBlob(data, fileName, mimeType) {
    const blob = new Blob([data], { type: mimeType });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.URL.revokeObjectURL(url);
}

//第二項==========================================================================

let totalPages = 0;

// 選擇檔案後顯示檔名與總頁數
async function handleFileSelect(input) {
    const label = document.getElementById('fileLabel');
    const pageInfo = document.getElementById('pageInfo');

    if (!input.files || input.files.length === 0) {
        label.textContent = '選擇檔案';
        pageInfo.textContent = '輸入要提取的頁碼：';
        totalPages = 0;
        return;
    }

    const file = input.files[0];
    label.textContent = file.name;

    if (typeof PDFLib !== 'undefined') {
        try {
            const arrayBuffer = await file.arrayBuffer();
            const pdfDoc = await PDFLib.PDFDocument.load(arrayBuffer, { ignoreEncryption: true });
            totalPages = pdfDoc.getPageCount();
            pageInfo.textContent = `輸入要提取的頁碼（共 ${totalPages} 頁）：`;
        } catch (e) {
            pageInfo.textContent = '無法讀取頁數，請確認檔案狀態';
        }
    }
}

// 解析使用者輸入的頁碼字串（支援單頁如 "1, 4" 與連續頁如 "2-5"）
function parsePageRanges(rangeStr, maxPages) {
    const indices = new Set();
    const parts = rangeStr.split(',');

    for (let part of parts) {
        part = part.trim();
        if (!part) continue;

        if (part.includes('-')) {
            const [start, end] = part.split('-').map(Number);
            if (isNaN(start) || isNaN(end) || start < 1 || end > maxPages || start > end) {
                throw new Error(`頁碼範圍 "${part}" 無效（有效範圍為 1 到 ${maxPages}）`);
            }
            for (let i = start; i <= end; i++) {
                indices.add(i - 1); // 轉換為從 0 開始的索引
            }
        } else {
            const pageNum = Number(part);
            if (isNaN(pageNum) || pageNum < 1 || pageNum > maxPages) {
                throw new Error(`頁碼 "${part}" 無效（有效範圍為 1 到 ${maxPages}）`);
            }
            indices.add(pageNum - 1);
        }
    }
    return Array.from(indices).sort((a, b) => a - b);
}

//第三項==========================================================================

async function splitPDF() {
    if (typeof PDFLib === 'undefined') {
        alert('PDFLib 套件尚未載入成功！請檢查 script 網址是否已手動補齊。');
        return;
    }

    const file = document.getElementById('pdfInput').files[0];
    const rangeStr = document.getElementById('pageRange').value;

    if (!file) {
        alert('請先選擇一個 PDF 檔案！');
        return;
    }
    if (!rangeStr.trim()) {
        alert('請輸入要提取的頁碼（例如：1 或 2-4）！');
        return;
    }

    try {
        const arrayBuffer = await file.arrayBuffer();
        const srcPdf = await PDFLib.PDFDocument.load(arrayBuffer, { ignoreEncryption: true });
        const maxPages = srcPdf.getPageCount();

        // 取得目標頁碼索引陣列
        const pageIndices = parsePageRanges(rangeStr, maxPages);
        if (pageIndices.length === 0) {
            alert('請輸入有效的頁碼！');
            return;
        }

        // 建立新 PDF 並複製指定頁面
        const newPdf = await PDFLib.PDFDocument.create();
        const copiedPages = await newPdf.copyPages(srcPdf, pageIndices);
        copiedPages.forEach((page) => newPdf.addPage(page));

        const pdfBytes = await newPdf.save();
        downloadBlob(pdfBytes, 'split_output.pdf', 'application/pdf');

    } catch (error) {
        console.error(error);
        alert('拆分失敗！' + error.message);
    }
}

function downloadBlob(data, fileName, mimeType) {
    const blob = new Blob([data], { type: mimeType });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.URL.revokeObjectURL(url);
}

//第四項==========================================================================

const WORKER_URL = 'https://unpkg.com/pdfjs-dist@3.11.174/build/pdf.worker.min.js';

function handleFileSelect(input) {
    const label = document.getElementById('fileLabel');
    const status = document.getElementById('statusText');
    if (input.files && input.files.length > 0) {
        label.textContent = input.files[0].name;
        status.textContent = '準備就緒，點擊下方按鈕開始轉換';
    } else {
        label.textContent = '選擇 PDF 檔案';
        status.textContent = '尚未選擇檔案';
    }
}

async function pdfToImages() {
    if (typeof pdfjsLib === 'undefined') {
        alert('PDF.js 套件尚未載入！請確認第 6 行的 script 網址已手動補齊。');
        return;
    }

    // 設定 PDF.js 背景運算核心 (Worker)
    pdfjsLib.GlobalWorkerOptions.workerSrc = WORKER_URL;

    const file = document.getElementById('pdfInput').files[0];
    const status = document.getElementById('statusText');

    if (!file) {
        alert('請先選擇一個 PDF 檔案！');
        return;
    }

    try {
        status.textContent = '正在讀取 PDF...';
        const arrayBuffer = await file.arrayBuffer();
        const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
        const totalPages = pdf.numPages;

        // 逐頁渲染並匯出圖片
        for (let pageNum = 1; pageNum <= totalPages; pageNum++) {
            status.textContent = `正在轉換第 ${pageNum} / ${totalPages} 頁...`;

            const page = await pdf.getPage(pageNum);
            // scale: 2 代表 2 倍解析度（約 144 DPI），字體會非常清晰；若想更快可改 1.5
            const viewport = page.getViewport({ scale: 2.0 });

            // 建立隱藏的 canvas 畫布
            const canvas = document.createElement('canvas');
            const context = canvas.getContext('2d');
            canvas.width = viewport.width;
            canvas.height = viewport.height;

            // 將 PDF 頁面繪製到畫布上
            await page.render({ canvasContext: context, viewport: viewport }).promise;

            // 將畫布轉為 PNG 圖片並觸發下載（若要 JPG 可改 'image/jpeg', 0.9）
            const imgDataUrl = canvas.toDataURL('image/png');
            downloadDataUrl(imgDataUrl, `page_${pageNum}.png`);

            // 稍微停頓 300 毫秒，避免多頁同時下載被瀏覽器阻擋
            await new Promise(resolve => setTimeout(resolve, 300));
        }

        status.textContent = `轉換完成！共下載 ${totalPages} 張圖片`;

    } catch (error) {
        console.error(error);
        status.textContent = '轉換發生錯誤';
        alert('PDF 轉圖片失敗！錯誤原因：' + error.message);
    }
}

function downloadDataUrl(dataUrl, fileName) {
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
}

//第5項==========================================================================

// 將文字透過 Canvas 轉成透明背景的 PNG（完美支援中文、Emoji 與特殊符號）
function createTextWatermarkImage(text) {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const fontSize = 48;
    ctx.font = `bold ${fontSize}px sans-serif`;

    // 依據文字長度動態計算畫布寬高
    const textWidth = ctx.measureText(text).width;
    canvas.width = textWidth + 40;
    canvas.height = fontSize * 1.8;

    // 重新設定字體並繪製半透明灰色文字
    ctx.font = `bold ${fontSize}px sans-serif`;
    ctx.fillStyle = 'rgba(120, 120, 120, 1)';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, canvas.width / 2, canvas.height / 2);

    return canvas.toDataURL('image/png');
}

async function addWatermark() {
    if (typeof PDFLib === 'undefined') {
        alert('PDFLib 套件尚未載入成功！請檢查 script 網址是否已手動補齊。');
        return;
    }

    const file = document.getElementById('pdfInput').files[0];
    const text = document.getElementById('wmText').value.trim();
    const opacity = parseFloat(document.getElementById('wmOpacity').value);

    if (!file) return alert('請先選擇一個 PDF 檔案！');
    if (!text) return alert('請輸入浮水印文字！');

    try {
        const arrayBuffer = await file.arrayBuffer();
        const pdfDoc = await PDFLib.PDFDocument.load(arrayBuffer, { ignoreEncryption: true });

        // 1. 產生浮水印 PNG 並嵌入 PDF
        const pngDataUrl = createTextWatermarkImage(text);
        const watermarkImage = await pdfDoc.embedPng(pngDataUrl);
        const wmDims = watermarkImage.scale(1);

        // 2. 取得所有頁面，逐頁在正中央斜向蓋上浮水印
        const pages = pdfDoc.getPages();
        const angleRad = (30 * Math.PI) / 180; // 傾斜 30 度

        for (const page of pages) {
            const { width, height } = page.getSize();

            // 計算旋轉後的中心點偏移，確保浮水印精準落在頁面正中央
            const centerX = width / 2;
            const centerY = height / 2;
            const x = centerX - (wmDims.width / 2) * Math.cos(angleRad) + (wmDims.height / 2) * Math.sin(angleRad);
            const y = centerY - (wmDims.width / 2) * Math.sin(angleRad) - (wmDims.height / 2) * Math.cos(angleRad);

            page.drawImage(watermarkImage, {
                x: x,
                y: y,
                width: wmDims.width,
                height: wmDims.height,
                rotate: PDFLib.degrees(30),
                opacity: opacity,
            });
        }

        // 3. 儲存並下載
        const pdfBytes = await pdfDoc.save();
        const blob = new Blob([pdfBytes], { type: 'application/pdf' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'watermarked_output.pdf';
        a.click();
        URL.revokeObjectURL(url);

    } catch (error) {
        console.error(error);
        alert('加入浮水印失敗！錯誤原因：' + error.message);
    }
};

//地6項==========================================================================

// 切換顯示/隱藏密碼
function togglePasswordVisibility(checkbox) {
    const pwdInput = document.getElementById('userPwd');
    pwdInput.type = checkbox.checked ? 'text' : 'password';
}

// 執行 PDF 加密並下載
async function encryptPDF() {
    if (typeof PDFLib === 'undefined') {
        alert('加密套件尚未載入完成，請確認網路連線後重新整理網頁！');
        return;
    }

    const file = document.getElementById('pdfInput').files[0];
    const password = document.getElementById('userPwd').value;

    if (!file) {
        alert('請先選擇一個 PDF 檔案！');
        return;
    }
    if (!password) {
        alert('請輸入要設定的開啟密碼！');
        return;
    }

    try {
        const arrayBuffer = await file.arrayBuffer();
        const pdfDoc = await PDFLib.PDFDocument.load(arrayBuffer, { ignoreEncryption: true });

        if (typeof pdfDoc.encrypt !== 'function') {
            alert('目前載入的套件版本不支援加密，請確認未同時引入舊版 pdf-lib！');
            return;
        }

        // 設定開啟密碼與權限限制
        await pdfDoc.encrypt({
            userPassword: password,
            ownerPassword: password,
            permissions: {
                printing: 'highResolution', // 允許高畫質列印
                modifying: false,           // 禁止修改內容
                copying: false,             // 禁止複製文字
            },
        });

        // 輸出並觸發下載
        const encryptedBytes = await pdfDoc.save();
        const blob = new Blob([encryptedBytes], { type: 'application/pdf' });
        const url = URL.createObjectURL(blob);

        const a = document.createElement('a');
        a.href = url;
        a.download = 'encrypted_' + file.name;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);

    } catch (error) {
        console.error(error);
        alert('加密失敗！錯誤原因：' + error.message);
    }
}