const first = ['Aarav','Diya','Kabir','Ananya','Ishaan','Meera','Vivaan','Saanvi','Arjun','Kiara','Reyansh','Aadhya','Rohan','Myra','Advik','Sara','Neil','Ira','Dev','Tara'];
const last = ['Sharma','Verma','Kapoor','Mehta','Patel','Singh','Rao','Malhotra','Gupta','Khan'];
const plans = ['Starter','Growth','Premium','Enterprise'];
const sources = ['Organic','Referral','Paid Ads','Partner'];
const cities = ['Delhi','Mumbai','Bengaluru','Pune','Hyderabad','Jaipur','Noida','Chennai'];
export function makeSeedCustomers() {
  return Array.from({length: 48}, (_, i) => {
    const n = i + 1;
    const inactive = [3, 8, 11, 17, 22, 28, 34, 41, 45].includes(n);
    const complaints = [4, 9, 15, 23, 29, 37, 44].includes(n) ? 3 : (n % 5 === 0 ? 2 : n % 3 === 0 ? 1 : 0);
    const activity = inactive ? 22 + (n % 13) : 1 + (n % 12);
    const completion = inactive ? 8 + (n * 3 % 28) : 38 + (n * 7 % 61);
    const plan = plans[n % plans.length];
    return {
      id: `CUS-${String(1000+n)}`, name: `${first[i % first.length]} ${last[(i*3) % last.length]}`,
      email: `${first[i % first.length].toLowerCase()}${n}@example.com`, plan,
      monthlySpend: plan === 'Starter' ? 499 : plan === 'Growth' ? 999 : plan === 'Premium' ? 1799 : 3999,
      lastActiveDays: activity, completion, complaints, tenureMonths: 2 + (n*7 % 34),
      paymentFailures: n % 11 === 0 ? 2 : n % 7 === 0 ? 1 : 0,
      satisfaction: Math.max(1, Math.min(5, inactive ? 2 : 3 + (n % 3))),
      source: sources[n % sources.length], city: cities[n % cities.length], status: 'Active',
      joined: new Date(Date.now() - (n*9+30)*86400000).toISOString().slice(0,10)
    };
  });
}
