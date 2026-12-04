const { resolveTurn } = await import("./lib/intent/resolve.js");
const roster = [{ id: "m", name: "महेश", balance: 1000 }];
for (const t of ["अभी ₹50 मैं इसमें से घटा दो","इसमें से 50 कम कर दो","isme se 50 kam kar do","मेरे को 100 लिख दो","उसको 50 दे दो","इनका 200 जमा","वो वाले का 100 उधार","अब इसमें 30 और जोड़ दो","हाँ तो 40 रुपये काट दो","यहाँ से 20 घटाओ","चलो फिर 50 उधार","एक काम करो 60 चढ़ा दो","अच्छा ठीक है 70 जमा कर लो","please add 90 udhaar","सुनो जरा 25 रुपए लिख लेना","गोपाल को 100 उधार","छोटू के खाते में 80 चढ़ा दो"]) {
  const r = resolveTurn(t, roster);
  console.log(t.padEnd(32), "→", (r.hint || r.command.intent).padEnd(16), JSON.stringify(r.command.customer_name));
}
