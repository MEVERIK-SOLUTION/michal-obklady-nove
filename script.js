/*
  Funkce kalkulátoru pro výpočet spotřeby dlažby.
  Skript načte katalog produktů, umožní uživateli zvolit
  rozměry místnosti, vybrat dlaždice a případně přidat
  montáž. V reálném čase vypočítává plochu a v závěru
  zobrazí přehled nákladů. Komentáře jsou přidány pro
  usnadnění orientace při úpravách.
*/

document.addEventListener('DOMContentLoaded', () => {
  // Globální stav
  let dataset = [];
  let area = 0.0;
  let selectedTileIndex = null;

  // Načteme domovské prvky
  const lengthInput = document.getElementById('length');
  const widthInput = document.getElementById('width');
  const areaSpan = document.getElementById('area');
  const tileSelect = document.getElementById('tile');
  const tileDetailsDiv = document.getElementById('tile-details');
  const installationCheckbox = document.getElementById('installation');
  const summaryDiv = document.getElementById('summary');

  // Funkce pro zobrazení konkrétního kroku
  function showStep(stepId) {
    document.querySelectorAll('.step').forEach((section) => {
      section.classList.add('hidden');
    });
    const active = document.getElementById(stepId);
    if (active) active.classList.remove('hidden');
  }

  // Dynamicky aktualizujeme plochu podle vstupních hodnot
  function updateArea() {
    const length = parseFloat(lengthInput.value);
    const width = parseFloat(widthInput.value);
    if (!isNaN(length) && !isNaN(width) && length > 0 && width > 0) {
      area = length * width;
      areaSpan.textContent = area.toFixed(2);
    } else {
      area = 0.0;
      areaSpan.textContent = '0';
    }
  }

  // Po přechodu na krok 2 naplníme seznam obkladů
  function populateTiles() {
    // Vyčištění selectu kromě první prázdné možnosti
    tileSelect.innerHTML = '<option value="">Vyberte obklad...</option>';
    dataset.forEach((item, index) => {
      const option = document.createElement('option');
      option.value = index;
      // Název + minimální cena za metr čtvereční
      option.textContent = `${item.title} (od ${item.min_price.toFixed(0)} Kč/m²)`;
      tileSelect.appendChild(option);
    });
  }

  // Výpočet rozměru dlaždice z textu varianty (např. "120 x 60cm/")
  function parseTileArea(item) {
    let tileArea = null;
    // Variantní tituly mohou obsahovat více variant oddělených středníkem.
    const firstVariant = (item.variant_titles || '').split(';')[0].trim();
    // Vyhledáme čísla před a po znaku x
    const regex = /(\d+(?:\.\d+)?)\s*x\s*(\d+(?:\.\d+)?)/i;
    const match = regex.exec(firstVariant);
    if (match) {
      const widthCm = parseFloat(match[1]);
      const heightCm = parseFloat(match[2]);
      // Přepočet cm² na m² (10 000 cm² = 1 m²)
      tileArea = (widthCm * heightCm) / 10000;
    }
    return tileArea;
  }

  // Aktualizace informací o obkladu a orientační spotřeby při změně výběru
  function updateTileDetails() {
    const idx = parseInt(tileSelect.value, 10);
    selectedTileIndex = isNaN(idx) ? null : idx;
    tileDetailsDiv.innerHTML = '';
    if (selectedTileIndex === null) return;
    const item = dataset[selectedTileIndex];
    const tileArea = parseTileArea(item);
    // Pokud se rozměry nepodaří načíst, použijeme odhad 0.5 m² na kus
    const areaPerTile = tileArea || 0.5;
    const pieces = area > 0 ? Math.ceil((area / areaPerTile) * 1.1) : 0;
    tileDetailsDiv.innerHTML = `
      <p><strong>${item.title}</strong></p>
      <p><em>${item.vendor}</em></p>
      <p>Formáty: ${item.formats || 'Není uvedeno'}</p>
      <p>Povrchy: ${item.surfaces || 'Není uvedeno'}</p>
      <p>Cena od: ${item.min_price.toFixed(0)} Kč/m²</p>
      <p>Odhadovaná spotřeba: ${pieces} ks</p>
    `;
  }

  // Při načtení stránky načteme katalog obkladů
  fetch('catalog.json')
    .then((res) => res.json())
    .then((data) => {
      dataset = data;
      populateTiles();
    })
    .catch((err) => {
      console.error('Chyba při načítání katalogu:', err);
    });

  // Přidáme posluchače událostí pro vstupy a navigaci
  lengthInput.addEventListener('input', updateArea);
  widthInput.addEventListener('input', updateArea);
  tileSelect.addEventListener('change', updateTileDetails);

  // Navigace mezi kroky
  document.getElementById('to-step2').addEventListener('click', () => {
    updateArea();
    if (area > 0) {
      showStep('step2');
    } else {
      alert('Zadejte platné rozměry místnosti (šířku a délku větší než 0).');
    }
  });
  document.getElementById('to-step3').addEventListener('click', () => {
    if (selectedTileIndex !== null) {
      showStep('step3');
    } else {
      alert('Vyberte obklad pro pokračování.');
    }
  });
  document.getElementById('to-step4').addEventListener('click', () => {
    // Sestavíme výsledek
    if (selectedTileIndex === null) {
      alert('Vyberte obklad pro výpočet výsledku.');
      return;
    }
    const item = dataset[selectedTileIndex];
    const tileArea = parseTileArea(item) || 0.5;
    const pieces = Math.ceil((area / tileArea) * 1.1);
    const materialCost = area * item.min_price;
    const installationCost = installationCheckbox.checked ? area * 700 : 0;
    const totalCost = materialCost + installationCost;
    // Sestavení HTML výstupu
    summaryDiv.innerHTML = `
      <p><strong>Plocha:</strong> ${area.toFixed(2)} m²</p>
      <p><strong>Vybraný obklad:</strong> ${item.title}</p>
      <p><strong>Počet kusů:</strong> ${pieces} ks</p>
      <p><strong>Cena materiálu:</strong> ${materialCost.toFixed(0)} Kč</p>
      <p><strong>Cena montáže:</strong> ${installationCost.toFixed(0)} Kč</p>
      <hr />
      <p><strong>Celkem:</strong> ${totalCost.toFixed(0)} Kč</p>
    `;
    showStep('step4');
  });
  // Tlačítka zpět
  document.getElementById('back-step1').addEventListener('click', () => {
    showStep('step1');
  });
  document.getElementById('back-step2').addEventListener('click', () => {
    showStep('step2');
  });
  document.getElementById('back-step3').addEventListener('click', () => {
    showStep('step3');
  });
});