// What a partner platform might send. All imaginary.
const sample = (source, name, subject, description, order_id) => ({
  source,
  customer_name: name,
  customer_email: `${name.toLowerCase().replace(/\s+/g, ".")}@example.com`,
  subject,
  description,
  order_id,
});

module.exports = [
  sample("Amazon", "Kabir Singh", "Where is my order?", "My order shipped. How many days will delivery take?", "AMZ-6006"),
  sample("Flipkart", "Rahul Verma", "Still waiting for refund", "My refund has not arrived even after 7 days.", "FK-2002"),
  sample("Amazon", "Priya Sharma", "Damaged product received", "I received a damaged product. The jar is cracked.", "AMZ-1001"),
  sample("Other partner", "Tanvi Shah", "Password reset", "How do I reset my password? The link expired."),
];
