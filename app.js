let selectedFiles = [];
let compressedResults = [];

const dropZone = document.getElementById("dropZone");
const fileInput = document.getElementById("fileInput");
const formatSelect = document.getElementById("formatSelect");
const qualitySlider = document.getElementById("qualitySlider");
const qualityValue = document.getElementById("qualityValue");
const fileCount = document.getElementById("fileCount");
const totalSize = document.getElementById("totalSize");
const previewSection = document.getElementById("previewSection");
const previewGrid = document.getElementById("previewGrid");
const emptyState = document.getElementById("emptyState");
const compressBtn = document.getElementById("compressBtn");
const clearBtn = document.getElementById("clearBtn");
const resultsSection = document.getElementById("resultsSection");
const resultsGrid = document.getElementById("resultsGrid");
const downloadAllBtn = document.getElementById("downloadAllBtn");
const newCompressionBtn = document.getElementById("newCompressionBtn");
const progressContainer = document.getElementById("progressContainer");
const progressBar = document.getElementById("progressBar");

// Drop zone events
dropZone.addEventListener("click", () => fileInput.click());
dropZone.addEventListener("dragover", (e) => {
  e.preventDefault();
  dropZone.classList.add("dragover");
});
dropZone.addEventListener("dragleave", () =>
  dropZone.classList.remove("dragover")
);
dropZone.addEventListener("drop", (e) => {
  e.preventDefault();
  dropZone.classList.remove("dragover");
  handleFiles(e.dataTransfer.files);
});

fileInput.addEventListener("change", (e) => handleFiles(e.target.files));

function handleFiles(files) {
  selectedFiles = Array.from(files).filter((f) => f.type.startsWith("image/"));
  updatePreview();
}

function updatePreview() {
  if (selectedFiles.length === 0) {
    previewSection.style.display = "none";
    resultsSection.style.display = "none";
    emptyState.style.display = "block";
    progressContainer.classList.remove("show");
    return;
  }

  emptyState.style.display = "none";
  previewSection.style.display = "block";
  resultsSection.style.display = "none";
  progressContainer.classList.remove("show");

  fileCount.textContent = selectedFiles.length;
  const total = selectedFiles.reduce((sum, f) => sum + f.size, 0);
  totalSize.textContent = (total / 1024).toFixed(1) + " KB";

  previewGrid.innerHTML = selectedFiles
    .map(
      (file, idx) => `
                <div class="preview-item">
                    <img src="${URL.createObjectURL(
                      file
                    )}" class="preview-img" alt="${file.name}">
                    <div class="preview-info">
                        <div class="preview-name">${file.name}</div>
                        <div class="preview-size">${(file.size / 1024).toFixed(
                          1
                        )} KB</div>
                    </div>
                </div>
            `
    )
    .join("");
}

qualitySlider.addEventListener("input", (e) => {
  qualityValue.textContent = e.target.value;
});

compressBtn.addEventListener("click", async () => {
  compressBtn.innerHTML = '<span class="loading"></span>';
  compressBtn.disabled = true;
  progressContainer.classList.add("show");

  const format = formatSelect.value;
  const quality = qualitySlider.value / 100;

  compressedResults = [];
  for (let i = 0; i < selectedFiles.length; i++) {
    const result = await compressImage(selectedFiles[i], format, quality);
    compressedResults.push(result);

    // Update progress bar
    const progress = ((i + 1) / selectedFiles.length) * 100;
    progressBar.style.width = progress + "%";
  }

  displayResults();
  compressBtn.textContent = "Compress All";
  compressBtn.disabled = false;
  setTimeout(() => progressContainer.classList.remove("show"), 1000);
});

async function compressImage(file, format, quality) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = async (e) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0);

        const mimeType = format === "webp" ? "image/webp" : `image/${format}`;
        canvas.toBlob(
          (blob) => {
            const newFile = new File([blob], file.name, { type: mimeType });
            resolve({
              original: file,
              compressed: newFile,
              originalSize: file.size,
              compressedSize: blob.size,
              thumbnail: canvas.toDataURL("image/jpeg", 0.6),
            });
          },
          mimeType,
          quality
        );
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  });
}

function displayResults() {
  resultsGrid.innerHTML = compressedResults
    .map((result) => {
      const reduction = (
        (1 - result.compressedSize / result.originalSize) *
        100
      ).toFixed(0);
      return `
                    <div class="preview-item">
                        <img src="${
                          result.thumbnail
                        }" class="preview-img" alt="${result.original.name}">
                        <div class="preview-info">
                            <div class="preview-name">${
                              result.original.name
                            }</div>
                            <div class="preview-size">
                                <div>${(result.compressedSize / 1024).toFixed(
                                  1
                                )} KB</div>
                                <div class="size-reduction">↓ ${reduction}%</div>
                            </div>
                        </div>
                    </div>
                `;
    })
    .join("");
  resultsSection.style.display = "block";
  window.scrollTo(0, resultsSection.offsetTop - 100);
}

downloadAllBtn.addEventListener("click", () => {
  compressedResults.forEach((result) => {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(result.compressed);
    link.download = result.original.name;
    link.click();
  });
});

clearBtn.addEventListener("click", () => {
  selectedFiles = [];
  fileInput.value = "";
  updatePreview();
});

newCompressionBtn.addEventListener("click", () => {
  selectedFiles = [];
  compressedResults = [];
  fileInput.value = "";
  updatePreview();
});
