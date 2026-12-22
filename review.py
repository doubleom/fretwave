"""Run with Python and Playwright Chromium from the project directory."""
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright

with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path=which("chromium"))
    page = browser.new_page(has_touch=True, is_mobile=True)
    errors = []
    page.on("pageerror", lambda error: errors.append(error))
    page.route("http://localhost/**", lambda route: route.fulfill(
        path=Path(route.request.url.split("/")[-1])))
    requests = []
    page.on("request", lambda request: requests.append(request.url))
    page.add_init_script("""window.violations = [];
        document.addEventListener('securitypolicyviolation', e => violations.push(e.effectiveDirective));""")
    page.goto("http://localhost/index.html")
    page.evaluate("""() => {
      const formulas = {
        Major: '1 2 3 4 5 6 7',
        'Natural minor': '1 2 ♭3 4 5 ♭6 ♭7',
        'Major pentatonic': '1 2 3 5 6',
        'Minor pentatonic': '1 ♭3 4 5 ♭7',
        Blues: '1 ♭3 4 ♭5 5 ♭7'
      };
      function pitch(label, alphabet) {
        let value = [0,2,4,5,7,9,11][alphabet.indexOf(label.match(/[A-G1-7]/)[0])];
        for (const ch of label) value += ch === '♭' ? -1 : ch === '♯' ? 1 : 0;
        return (value + 12) % 12;
      }
      for (let k=0;k<12;k++) for (const [type,formula] of Object.entries(formulas)) {
        key.value = k;
        scale.value = type;
        scale.dispatchEvent(new Event('change'));
        const degrees = formula.split(' ');
        for (const mode of modes) {
          mode.click();
          const cells = board.querySelectorAll('.cell');
          if (cells.length !== 138) throw Error('Missing frets');
          cells.forEach((cell,i) => {
            const midi = [64,59,55,50,45,40][Math.floor(i/23)] + i%23;
            const degree = degrees.find(d => pitch(d,'1234567') === (midi-k)%12);
            const button = cell.querySelector('button');
            if (!!degree !== !!button || button && (
                Number(button.dataset.midi) !== midi ||
                button.classList.contains('root') !== (degree === '1') ||
                (mode === modes[0] ? pitch(button.textContent,'CDEFGAB') !== midi%12
                                   : button.textContent !== degree)))
              throw Error([k,type,i,degree,cell.textContent].join(' '));
          });
        }
      }
    }""")
    page.select_option("#scale", "Minor pentatonic")
    page.select_option("#key", "9")
    page.get_by_text("Notes", exact=True).click()
    for width in [320, 375, 390, 430, 844, 1440]:
        page.set_viewport_size({"width": width, "height": 844})
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        page.locator("#play").tap()
        page.wait_for_timeout(100)
        assert page.evaluate("voice.oscillator.frequency.value === 220")
        assert page.evaluate("audio.state === 'running'")
        page.locator("#play").tap()
        assert page.evaluate("!voice && !timer")
        page.locator("#board button").first.focus()
        page.keyboard.press("End")
        page.keyboard.press("ArrowDown")
        assert page.evaluate("document.activeElement.getAttribute('aria-label').startsWith('String 2')")
        page.keyboard.press("Enter")
        assert page.evaluate("!!voice")
        page.keyboard.press("Home")
        page.keyboard.press("ArrowUp")
    assert set(requests) == {"http://localhost/" + name for name in ("index.html", "app.js", "style.css")}
    assert page.evaluate("violations.length === 0")
    assert not errors, errors
    browser.close()
    print("Fretwave checks passed")
