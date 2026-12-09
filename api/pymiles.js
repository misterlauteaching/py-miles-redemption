export default async function handler(req, res) {
  const { studentId } = req.query;

  if (!studentId) {
    return res.status(400).json({ error: 'Missing studentId' });
  }

  try {
    const response = await fetch(
      `https://app.puiying.edu.hk/apimile/QueryMileInfo?StudentID=${encodeURIComponent(studentId)}`
    );

    if (!response.ok) {
      throw new Error(`School API returned ${response.status}`);
    }

    const data = await response.json();

    if (!data.Success || !data.Data) {
      return res.status(404).json({ error: 'Student not found in PY Miles' });
    }

    // Strictly read-only: return only name and available Silver Miles
    return res.status(200).json({
      studentId: data.Data.StudentID,
      chName: data.Data.ChName,
      silverRemain: data.Data.MileSum?.SilverXcRemain ?? 0,
    });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
}