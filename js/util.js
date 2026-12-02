// util.js - perhitungan lokasi sederhana
export function jarakKilometer(lat1, lon1, lat2, lon2) {
  const radian = derajat => derajat * Math.PI / 180;
  const jariJariBumi = 6371;
  const bedaLat = radian(lat2 - lat1);
  const bedaLon = radian(lon2 - lon1);
  const a = Math.sin(bedaLat / 2) ** 2
    + Math.cos(radian(lat1))
    * Math.cos(radian(lat2))
    * Math.sin(bedaLon / 2) ** 2;
  return jariJariBumi * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}
