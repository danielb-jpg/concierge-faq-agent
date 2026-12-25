"""Quick check that retrieval and FAQ-only mode behave. Run: python selftest.py"""
import os
os.environ.pop("GEMINI_API_KEY", None)  # force FAQ-only mode so this works offline
from pathlib import Path
from agent import FaqAgent, load_businesses

agent = FaqAgent(load_businesses(Path(__file__).parent / "knowledge"))
cases = [
    ("gloss-atelier", "how much is gel x", False),
    ("gloss-atelier", "how long does a full set take", False),
    ("gloss-atelier", "do you do soak off", False),
    ("gloss-atelier", "I want to book for friday", True),
    ("gloss-atelier", "do you sell hair wigs", True),
    ("stillwater-spa", "price of hot stone massage", False),
    ("stillwater-spa", "what is in the full retreat", False),
    ("crown-and-razor", "do you cut kids hair", False),
    ("crown-and-razor", "can I talk to a human", True),
]
ok = True
for biz, q, expect_handoff in cases:
    r = agent.answer(biz, q)
    good = r["handoff"] == expect_handoff
    ok &= good
    print(("PASS" if good else "FAIL"), f"[{biz}] {q!r}\n      -> {r['answer'][:90]}  (handoff={r['handoff']})")
print("\nAll good" if ok else "\nSome checks failed")
