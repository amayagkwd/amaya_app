// Browsers can make random IDs themselves, so no extra package is needed.
// Transaction and category IDs are UUIDs, the same format the database uses.
export default function uuidv4() {
  return crypto.randomUUID()
}
