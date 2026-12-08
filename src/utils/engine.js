export function scoreCustomer(c) {
  let score = 8;
  score += Math.min(32, Number(c.lastActiveDays || 0) * 1.35);
  score += Math.max(0, 55 - Number(c.completion || 0)) * 0.42;
  score += Math.min(20, Number(c.complaints || 0) * 6);
  score += Math.min(18, Number(c.paymentFailures || 0) * 9);
  score += (5 - Number(c.satisfaction || 3)) * 5;
  if (Number(c.tenureMonths || 0) < 3) score += 7;
  score = Math.max(3, Math.min(97, Math.round(score)));
  const risk = score >= 65 ? 'High' : score >= 38 ? 'Medium' : 'Low';
  const reasons = [];
  if (c.lastActiveDays >= 14) reasons.push(`Inactive for ${c.lastActiveDays} days`);
  if (c.completion < 35) reasons.push('Low product/course engagement');
  if (c.complaints >= 2) reasons.push('Repeated support complaints');
  if (c.paymentFailures > 0) reasons.push('Payment friction detected');
  if (c.satisfaction <= 2) reasons.push('Low satisfaction score');
  if (!reasons.length) reasons.push('No major warning signals detected');
  return { score, risk, reasons };
}
export function getStrategy(c) {
  const {score,risk,reasons} = scoreCustomer(c);
  const actions = [];
  if (c.lastActiveDays >= 14) actions.push({title:'Launch a personal re-engagement',detail:'Send a helpful check-in with a deep link to the most relevant next step.',channel:'Email / in-app'});
  if (c.completion < 35) actions.push({title:'Offer guided onboarding',detail:'Recommend a short milestone plan and a 15-minute mentor or success-team session.',channel:'Customer success'});
  if (c.complaints >= 2) actions.push({title:'Escalate unresolved support issues',detail:'Assign a senior support owner and confirm resolution with the customer.',channel:'Priority support'});
  if (c.paymentFailures > 0) actions.push({title:'Resolve payment friction',detail:'Send a secure payment-update reminder and offer help with billing.',channel:'Billing'});
  if (c.satisfaction <= 2) actions.push({title:'Request a recovery conversation',detail:'Ask what went wrong, listen first, and agree on a clear resolution.',channel:'Customer success'});
  if (!actions.length) actions.push({title:'Reinforce the value they already receive',detail:'Share a relevant advanced feature, success story, or loyalty benefit.',channel:'Email / in-app'});
  if (risk === 'High') actions.push({title:'Create a 7-day save plan',detail:'Assign an owner, schedule a follow-up, and review engagement after the intervention.',channel:'Retention team'});
  return {score,risk,reasons,actions,summary:`${c.name} has a ${risk.toLowerCase()} churn risk (${score}/100). Prioritize ${actions[0].title.toLowerCase()} and review the outcome within 7 days.`};
}
export function money(n) { return new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:0}).format(Number(n)||0); }
