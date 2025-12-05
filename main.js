async function fetchEndangeredSpecies() {
    const tableBody = document.querySelector("#speciesTable tbody");
    tableBody.innerHTML = "";

    const endpoint = 'https://query.wikidata.org/sparql';
    const query = `
    SELECT DISTINCT ?animal ?animalLabel ?image WHERE {
      ?animal wdt:P141 ?status .
      FILTER(?status IN (wd:Q11394, wd:Q219127, wd:Q278113))
      OPTIONAL { ?animal wdt:P18 ?image. }
      SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
    }
    LIMIT 300
    `;

    const url = endpoint + '?query=' + encodeURIComponent(query);
    const headers = { 'Accept': 'application/sparql-results+json' };

    let data;
    try {
        const res = await fetch(url, { headers });
        data = await res.json();
    } catch (e) {
        console.error("Failed to fetch Wikidata:", e);
        document.querySelector("#errorNote").style.display = "block";
        document.querySelector("#errorNote").textContent = "Failed to load species.";
        document.querySelector("#status").style.display = "none";
        return;
    }

    // Map results
    let species = data.results.bindings.map(b => ({
        name: b.animalLabel.value,
        image: b.image ? b.image.value : null
    }));

    // Skip species with NO image at all
    species = species.filter(s => s.image);

    // 🚀 Validate images are real (skip broken ones)
    species = await filterValidImages(species);

    const popularKeywords = [
        "Elephant", "Tiger", "Panda", "Bear", "Lion", "Gorilla", 
        "Orangutan", "Rhino", "Leopard", "Turtle", "Whale", "Penguin",
        "Koala", "Wolf", "Cheetah", "Dolphin", "Jaguar", "Bird",
        "Otter", "Giraffe", "Hippopotamus", "Walrus", "Chimpanzee",
        "Parrot", "Bison", "Eagle", "Falcon", "Hawk", "Mouse", "Sloth",
        "Alligator", "Crocodile", "Seal", "Otter", "Cow", "Monkey",
        "Orca", "Shark", "Snow leopard", "Cat", "Kangaroo", "Horse",
        "Fish", "Moose", "Reindeer", "Seal", "Whale",
        "Turtle", "Fox"
    ];

    const filtered = species.filter(s =>
        popularKeywords.some(k => s.name.toLowerCase().includes(k.toLowerCase()))
    );

    // Deduplicate
    const seen = new Set();
    const deduped = filtered.filter(s => {
        if (seen.has(s.name)) return false;
        seen.add(s.name);
        return true;
    });

    // Fill up to 49
    let finalList = [...deduped];
    if (finalList.length < 49) {
        const remaining = species.filter(s => !seen.has(s.name));
        finalList = finalList.concat(remaining.slice(0, 49 - finalList.length));
    }

    finalList = finalList.sort(() => Math.random() - 0.5);

    // Build 7×7 table
    let idx = 0;
    for (let r = 0; r < 7; r++) {
        const row = document.createElement("tr");
        for (let c = 0; c < 7; c++) {
            const sp = finalList[idx++];
            const cell = document.createElement("td");
            cell.innerHTML = `
                <div class="sp-card">
                    <img src="${sp.image}" alt="${sp.name}">
                    <div class="sp-name">${sp.name}</div>
                </div>
            `;
            row.appendChild(cell);
        }
        tableBody.appendChild(row);
    }

    document.querySelector("#status").style.display = "none";
}

// 🔥 Image validation helper — SKIPS broken images.
function filterValidImages(species) {
    const checks = species.map(s =>
        new Promise(resolve => {
            const img = new Image();
            img.onload = () => resolve(s);
            img.onerror = () => resolve(null);
            img.src = s.image;
        })
    );
    return Promise.all(checks).then(results => results.filter(x => x));
}

window.addEventListener("DOMContentLoaded", fetchEndangeredSpecies);







