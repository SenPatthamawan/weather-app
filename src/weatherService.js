// weatherService.js

// ฟังก์ชันสำหรับดึงข้อมูลสภาพอากาศ
// ฟังก์ชันนี้รับชื่อเมืองเป็นพารามิเตอร์ และคืนค่าข้อมูลสภาพอากาศในรูปแบบ JSON object
async function getWeather(city) {
  try {
    // ตรวจสอบว่าผู้ใช้ใส่ชื่อเมืองหรือไม่
    if (!city || !city.trim()) {
      throw new Error('Please enter a city name.');
    }

    // ขั้นตอนที่ 1: ดึงละติจูดและลองจิจูดจากชื่อเมืองโดยใช้ Open-Meteo Geocoding API
    // API นี้ช่วยในการค้นหาตำแหน่งทางภูมิศาสตร์ของเมือง
    const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`;
    
    // ใช้ Fetch API เพื่อส่งคำขอไปยัง Geocoding API
    const geoResponse = await fetch(geoUrl);
    
    // ตรวจสอบว่าการเรียก API สำเร็จหรือไม่ (status code 200-299)
    if (!geoResponse.ok) {
      throw new Error(`Geocoding API failed with status: ${geoResponse.status}`);
    }
    
    // แปลงข้อมูลที่ได้รับเป็น JSON
    const geoData = await geoResponse.json();
    
    // ตรวจสอบว่าพบเมืองหรือไม่ในผลลัพธ์
    if (!geoData.results || geoData.results.length === 0) {
      throw new Error(`City "${city}" not found. Please check the spelling and try again.`);
    }
    
    // ดึงข้อมูลละติจูด ลองจิจูด และชื่อเมืองที่ถูกต้องจากผลลัพธ์
    const { latitude, longitude, name } = geoData.results[0];
    
    // ตรวจสอบว่าชื่อเมืองที่ผู้ใช้ใส่ตรงกับชื่อเมืองที่ API คืนมาหรือไม่
    // ต้องตรงกันเป๊ะๆ (case-insensitive) เพื่อความถูกต้อง
    if (city.toLowerCase().trim() !== name.toLowerCase().trim()) {
      throw new Error(`City "${city}" not found. Please check the spelling and try again.`);
    }
    
    // ขั้นตอนที่ 2: ดึงข้อมูลสภาพอากาศปัจจุบันโดยใช้ละติจูดและลองจิจูดที่ได้
    // API นี้ให้ข้อมูลสภาพอากาศตามตำแหน่ง
    const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current_weather=true`;
    
    // ส่งคำขอไปยัง Weather API
    const weatherResponse = await fetch(weatherUrl);
    
    // ตรวจสอบว่าการเรียก API สำเร็จหรือไม่
    if (!weatherResponse.ok) {
      throw new Error(`Weather API failed with status: ${weatherResponse.status}`);
    }
    
    // แปลงข้อมูลเป็น JSON
    const weatherData = await weatherResponse.json();
    
    // ดึงอุณหภูมิและรหัสสภาพอากาศจากข้อมูลปัจจุบัน
    const { temperature, weathercode } = weatherData.current_weather;
    
    // ขั้นตอนที่ 3: แปลงรหัสสภาพอากาศ (weathercode) เป็นคำอธิบายที่เข้าใจง่าย
    // Open-Meteo ใช้รหัสตัวเลขสำหรับสภาพอากาศ เราต้อง map เป็นคำอธิบาย
    const weatherDescriptions = {
      0: 'Clear sky',
      1: 'Mainly clear',
      2: 'Partly cloudy',
      3: 'Overcast',
      45: 'Fog',
      48: 'Depositing rime fog',
      51: 'Light drizzle',
      53: 'Moderate drizzle',
      55: 'Dense drizzle',
      56: 'Light freezing drizzle',
      57: 'Dense freezing drizzle',
      61: 'Slight rain',
      63: 'Moderate rain',
      65: 'Heavy rain',
      66: 'Light freezing rain',
      67: 'Heavy freezing rain',
      71: 'Slight snow fall',
      73: 'Moderate snow fall',
      75: 'Heavy snow fall',
      77: 'Snow grains',
      80: 'Slight rain showers',
      81: 'Moderate rain showers',
      82: 'Heavy rain showers',
      85: 'Slight snow showers',
      86: 'Heavy snow showers',
      95: 'Thunderstorm',
      96: 'Thunderstorm with slight hail',
      99: 'Thunderstorm with heavy hail'
    };
    
    // หาคำอธิบายจากรหัส ถ้าไม่พบใช้ 'Unknown weather condition'
    const description = weatherDescriptions[weathercode] || 'Unknown weather condition';
    
    // คืนค่าเป็น JSON object ที่ประกอบด้วยชื่อเมือง อุณหภูมิ และคำอธิบาย
    return {
      city: name, // ใช้ชื่อเมืองจาก API เพื่อความถูกต้อง (อาจมี capitalization ที่ดีกว่า)
      temperature: temperature, // อุณหภูมิในหน่วยเซลเซียส
      description: description
    };
    
  } catch (error) {
    // จัดการข้อผิดพลาดในกรณีต่างๆ
    // ตรวจสอบว่าข้อผิดพลาดเป็น network error หรือไม่ (เช่น ไม่มีอินเทอร์เน็ต)
    if (error.name === 'TypeError' && error.message.includes('fetch')) {
      throw new Error('Network error: Please check your internet connection and try again.');
    } else {
      // ส่งต่อข้อผิดพลาดอื่นๆ เช่น API failure หรือ city not found
      throw error;
    }
  }
}

// ส่งออกฟังก์ชันเพื่อให้ไฟล์อื่นนำไปใช้ได้
export default getWeather;