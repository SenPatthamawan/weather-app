import { jest } from '@jest/globals';
import getWeather from '../weatherService.js';

// Mock fetch globally
global.fetch = jest.fn();

describe('getWeather function', () => {
  beforeEach(() => {
    // Clear all mocks before each test
    jest.clearAllMocks();
  });

  describe('กรณีทดสอบ: ชื่อเมืองที่ถูกต้อง', () => {
    test('ควรส่งคืนข้อมูลสภาพอากาศเมื่อใส่ชื่อเมืองที่ถูกต้อง (Bangkok)', async () => {
      // Mock ข้อมูลการตอบกลับจาก Geocoding API
      const mockGeoResponse = {
        results: [{
          latitude: 13.7563,
          longitude: 100.5018,
          name: 'Bangkok'
        }]
      };

      // Mock ข้อมูลการตอบกลับจาก Weather API
      const mockWeatherResponse = {
        current_weather: {
          temperature: 32.5,
          weathercode: 1
        }
      };

      // ตั้งค่า mock สำหรับการเรียก API ครั้งแรก (Geocoding)
      fetch.mockImplementationOnce(() =>
        Promise.resolve({
          ok: true,
          json: () => Promise.resolve(mockGeoResponse)
        })
      );

      // ตั้งค่า mock สำหรับการเรียก API ครั้งที่สอง (Weather)
      fetch.mockImplementationOnce(() =>
        Promise.resolve({
          ok: true,
          json: () => Promise.resolve(mockWeatherResponse)
        })
      );

      const result = await getWeather('Bangkok');

      expect(result).toEqual({
        city: 'Bangkok',
        temperature: 32.5,
        description: 'Mainly clear'
      });

      expect(fetch).toHaveBeenCalledTimes(2);
      expect(fetch).toHaveBeenNthCalledWith(1,
        'https://geocoding-api.open-meteo.com/v1/search?name=Bangkok&count=1&language=en&format=json'
      );
      expect(fetch).toHaveBeenNthCalledWith(2,
        'https://api.open-meteo.com/v1/forecast?latitude=13.7563&longitude=100.5018&current_weather=true'
      );
    });

    test('ควรส่งคืนข้อมูลสภาพอากาศเมื่อใส่ชื่อเมืองที่ถูกต้อง (London)', async () => {
      const mockGeoResponse = {
        results: [{
          latitude: 51.5074,
          longitude: -0.1278,
          name: 'London'
        }]
      };

      const mockWeatherResponse = {
        current_weather: {
          temperature: 15.2,
          weathercode: 61
        }
      };

      fetch.mockImplementationOnce(() =>
        Promise.resolve({
          ok: true,
          json: () => Promise.resolve(mockGeoResponse)
        })
      );

      fetch.mockImplementationOnce(() =>
        Promise.resolve({
          ok: true,
          json: () => Promise.resolve(mockWeatherResponse)
        })
      );

      const result = await getWeather('London');

      expect(result).toEqual({
        city: 'London',
        temperature: 15.2,
        description: 'Slight rain'
      });
    });

    test('ควรส่งคืนข้อมูลสภาพอากาศเมื่อใส่ชื่อเมืองที่มี space (New York)', async () => {
      const mockGeoResponse = {
        results: [{
          latitude: 40.7128,
          longitude: -74.0060,
          name: 'New York'
        }]
      };

      const mockWeatherResponse = {
        current_weather: {
          temperature: 22.1,
          weathercode: 2
        }
      };

      fetch.mockImplementationOnce(() =>
        Promise.resolve({
          ok: true,
          json: () => Promise.resolve(mockGeoResponse)
        })
      );

      fetch.mockImplementationOnce(() =>
        Promise.resolve({
          ok: true,
          json: () => Promise.resolve(mockWeatherResponse)
        })
      );

      const result = await getWeather('New York');

      expect(result).toEqual({
        city: 'New York',
        temperature: 22.1,
        description: 'Partly cloudy'
      });
    });
  });

  describe('กรณีทดสอบ: ชื่อเมืองที่ไม่มีอยู่จริง', () => {
    test('ควรส่งคืนข้อความแจ้งข้อผิดพลาดเมื่อใส่ชื่อเมืองที่ไม่มีอยู่จริง', async () => {
      const mockGeoResponse = {
        results: [] // ไม่พบเมือง
      };

      fetch.mockImplementationOnce(() =>
        Promise.resolve({
          ok: true,
          json: () => Promise.resolve(mockGeoResponse)
        })
      );

      await expect(getWeather('NonExistentCity123')).rejects.toThrow(
        'City "NonExistentCity123" not found. Please check the spelling and try again.'
      );

      expect(fetch).toHaveBeenCalledTimes(1);
    });

    test('ควรส่งคืนข้อความแจ้งข้อผิดพลาดเมื่อใส่ชื่อเมืองที่สะกดผิด', async () => {
      const mockGeoResponse = {
        results: [{
          latitude: 13.7563,
          longitude: 100.5018,
          name: 'Bangkok' // API คืนชื่อ Bangkok
        }]
      };

      fetch.mockImplementationOnce(() =>
        Promise.resolve({
          ok: true,
          json: () => Promise.resolve(mockGeoResponse)
        })
      );

      // ผู้ใช้ใส่ชื่อที่ไม่ตรงเป๊ะๆ
      await expect(getWeather('Bangkoko')).rejects.toThrow(
        'City "Bangkoko" not found. Please check the spelling and try again.'
      );

      expect(fetch).toHaveBeenCalledTimes(1);
    });

    test('ควรส่งคืนข้อความแจ้งข้อผิดพลาดเมื่อใส่ชื่อเมืองที่ไม่ตรงกับผลลัพธ์จาก API', async () => {
      const mockGeoResponse = {
        results: [{
          latitude: 51.5074,
          longitude: -0.1278,
          name: 'London' // API คืนชื่อ London
        }]
      };

      fetch.mockImplementationOnce(() =>
        Promise.resolve({
          ok: true,
          json: () => Promise.resolve(mockGeoResponse)
        })
      );

      // ผู้ใช้ใส่ชื่อที่คล้ายแต่ไม่ตรง
      await expect(getWeather('LONDON')).rejects.toThrow(
        'City "LONDON" not found. Please check the spelling and try again.'
      );
    });

    test('ควรส่งคืนข้อความแจ้งข้อผิดพลาดเมื่อใส่ชื่อเมืองที่มี extra spaces', async () => {
      const mockGeoResponse = {
        results: [{
          latitude: 40.7128,
          longitude: -74.0060,
          name: 'New York' // API คืนชื่อ "New York"
        }]
      };

      fetch.mockImplementationOnce(() =>
        Promise.resolve({
          ok: true,
          json: () => Promise.resolve(mockGeoResponse)
        })
      );

      // ผู้ใช้ใส่ชื่อที่มี extra spaces
      await expect(getWeather(' New York ')).rejects.toThrow(
        'City " New York " not found. Please check the spelling and try again.'
      );
    });
  });

  describe('กรณีทดสอบ: การไม่ใส่ข้อมูล (Empty input)', () => {
    test('ควรส่งคืนข้อความแจ้งข้อผิดพลาดเมื่อใส่ empty string', async () => {
      await expect(getWeather('')).rejects.toThrow(
        'Please enter a city name.'
      );

      expect(fetch).not.toHaveBeenCalled();
    });

    test('ควรส่งคืนข้อความแจ้งข้อผิดพลาดเมื่อใส่ whitespace เฉยๆ', async () => {
      await expect(getWeather('   ')).rejects.toThrow(
        'Please enter a city name.'
      );

      expect(fetch).not.toHaveBeenCalled();
    });

    test('ควรส่งคืนข้อความแจ้งข้อผิดพลาดเมื่อใส่ null', async () => {
      await expect(getWeather(null)).rejects.toThrow(
        'Please enter a city name.'
      );

      expect(fetch).not.toHaveBeenCalled();
    });

    test('ควรส่งคืนข้อความแจ้งข้อผิดพลาดเมื่อใส่ undefined', async () => {
      await expect(getWeather(undefined)).rejects.toThrow(
        'Please enter a city name.'
      );

      expect(fetch).not.toHaveBeenCalled();
    });
  });

  describe('กรณีทดสอบ: สถานการณ์ที่ API ขัดข้อง', () => {
    test('ควรจัดการกับ Geocoding API ที่ส่ง status code ที่ไม่ใช่ 200', async () => {
      fetch.mockImplementationOnce(() =>
        Promise.resolve({
          ok: false,
          status: 500
        })
      );

      await expect(getWeather('Bangkok')).rejects.toThrow(
        'Geocoding API failed with status: 500'
      );

      expect(fetch).toHaveBeenCalledTimes(1);
    });

    test('ควรจัดการกับ Weather API ที่ส่ง status code ที่ไม่ใช่ 200', async () => {
      const mockGeoResponse = {
        results: [{
          latitude: 13.7563,
          longitude: 100.5018,
          name: 'Bangkok'
        }]
      };

      fetch.mockImplementationOnce(() =>
        Promise.resolve({
          ok: true,
          json: () => Promise.resolve(mockGeoResponse)
        })
      );

      fetch.mockImplementationOnce(() =>
        Promise.resolve({
          ok: false,
          status: 404
        })
      );

      await expect(getWeather('Bangkok')).rejects.toThrow(
        'Weather API failed with status: 404'
      );
    });

    test('ควรจัดการกับ network error (fetch failed)', async () => {
      fetch.mockImplementationOnce(() =>
        Promise.reject(new TypeError('Failed to fetch'))
      );

      await expect(getWeather('Bangkok')).rejects.toThrow(
        'Network error: Please check your internet connection and try again.'
      );
    });

    test('ควรจัดการกับ timeout หรือ connection error', async () => {
      fetch.mockImplementationOnce(() =>
        Promise.reject(new Error('Connection timeout'))
      );

      await expect(getWeather('Bangkok')).rejects.toThrow(
        'Network error: Please check your internet connection and try again.'
      );
    });

    test('ควรจัดการกับ JSON parsing error จาก Geocoding API', async () => {
      fetch.mockImplementationOnce(() =>
        Promise.resolve({
          ok: true,
          json: () => Promise.reject(new Error('Invalid JSON'))
        })
      );

      await expect(getWeather('Bangkok')).rejects.toThrow(
        'Network error: Please check your internet connection and try again.'
      );
    });

    test('ควรจัดการกับ JSON parsing error จาก Weather API', async () => {
      const mockGeoResponse = {
        results: [{
          latitude: 13.7563,
          longitude: 100.5018,
          name: 'Bangkok'
        }]
      };

      fetch.mockImplementationOnce(() =>
        Promise.resolve({
          ok: true,
          json: () => Promise.resolve(mockGeoResponse)
        })
      );

      fetch.mockImplementationOnce(() =>
        Promise.resolve({
          ok: true,
          json: () => Promise.reject(new Error('Invalid JSON'))
        })
      );

      await expect(getWeather('Bangkok')).rejects.toThrow(
        'Network error: Please check your internet connection and try again.'
      );
    });
  });

  describe('กรณีทดสอบ: Edge cases และ boundary conditions', () => {
    test('ควรจัดการกับชื่อเมืองที่มี special characters ที่ตรงเป๊ะๆ', async () => {
      const mockGeoResponse = {
        results: [{
          latitude: 48.1351,
          longitude: 11.5820,
          name: 'München' // API คืนชื่อที่มี umlaut
        }]
      };

      const mockWeatherResponse = {
        current_weather: {
          temperature: 18.5,
          weathercode: 3
        }
      };

      fetch.mockImplementationOnce(() =>
        Promise.resolve({
          ok: true,
          json: () => Promise.resolve(mockGeoResponse)
        })
      );

      fetch.mockImplementationOnce(() =>
        Promise.resolve({
          ok: true,
          json: () => Promise.resolve(mockWeatherResponse)
        })
      );

      // ต้องใส่ชื่อที่ตรงเป๊ะๆ ถึงจะทำงาน
      const result = await getWeather('München');

      expect(result).toEqual({
        city: 'München',
        temperature: 18.5,
        description: 'Overcast'
      });
    });

    test('ควรส่งคืน error เมื่อชื่อเมืองที่มี special characters ไม่ตรงเป๊ะๆ', async () => {
      const mockGeoResponse = {
        results: [{
          latitude: 48.1351,
          longitude: 11.5820,
          name: 'München' // API คืน München
        }]
      };

      fetch.mockImplementationOnce(() =>
        Promise.resolve({
          ok: true,
          json: () => Promise.resolve(mockGeoResponse)
        })
      );

      // ผู้ใช้ใส่ Munich (ไม่มี umlaut) จะไม่ตรง
      await expect(getWeather('Munich')).rejects.toThrow(
        'City "Munich" not found. Please check the spelling and try again.'
      );
    });

    test('ควรจัดการกับชื่อเมืองที่มี space ที่ตรงเป๊ะๆ', async () => {
      const mockGeoResponse = {
        results: [{
          latitude: 40.7128,
          longitude: -74.0060,
          name: 'New York'
        }]
      };

      const mockWeatherResponse = {
        current_weather: {
          temperature: 22.1,
          weathercode: 0
        }
      };

      fetch.mockImplementationOnce(() =>
        Promise.resolve({
          ok: true,
          json: () => Promise.resolve(mockGeoResponse)
        })
      );

      fetch.mockImplementationOnce(() =>
        Promise.resolve({
          ok: true,
          json: () => Promise.resolve(mockWeatherResponse)
        })
      );

      // ต้องใส่ชื่อที่ตรงเป๊ะๆ รวมถึง spaces
      const result = await getWeather('New York');

      expect(result).toEqual({
        city: 'New York',
        temperature: 22.1,
        description: 'Clear sky'
      });
    });

    test('ควร encodeURIComponent ชื่อเมืองที่มี space และ special chars ที่ถูกต้อง', async () => {
      const mockGeoResponse = {
        results: [{
          latitude: 40.7128,
          longitude: -74.0060,
          name: 'New York'
        }]
      };

      const mockWeatherResponse = {
        current_weather: {
          temperature: 22.1,
          weathercode: 0
        }
      };

      fetch.mockImplementationOnce(() =>
        Promise.resolve({
          ok: true,
          json: () => Promise.resolve(mockGeoResponse)
        })
      );

      fetch.mockImplementationOnce(() =>
        Promise.resolve({
          ok: true,
          json: () => Promise.resolve(mockWeatherResponse)
        })
      );

      await getWeather('New York');

      expect(fetch).toHaveBeenNthCalledWith(1,
        'https://geocoding-api.open-meteo.com/v1/search?name=New%20York&count=1&language=en&format=json'
      );
    });

    test('ควรตรวจสอบ case-insensitive แต่ต้องตรงกันเป๊ะๆ', async () => {
      const mockGeoResponse = {
        results: [{
          latitude: 51.5074,
          longitude: -0.1278,
          name: 'London'
        }]
      };

      fetch.mockImplementationOnce(() =>
        Promise.resolve({
          ok: true,
          json: () => Promise.resolve(mockGeoResponse)
        })
      );

      // london (lowercase) ตรงกับ London (API) ในแง่ case-insensitive
      const mockWeatherResponse = {
        current_weather: {
          temperature: 15.0,
          weathercode: 1
        }
      };

      fetch.mockImplementationOnce(() =>
        Promise.resolve({
          ok: true,
          json: () => Promise.resolve(mockWeatherResponse)
        })
      );

      const result = await getWeather('london');

      expect(result.city).toBe('London');
    });

    test('ควรส่งคืน error เมื่อชื่อเมือง case-insensitive แต่ไม่ตรงกัน', async () => {
      const mockGeoResponse = {
        results: [{
          latitude: 51.5074,
          longitude: -0.1278,
          name: 'London'
        }]
      };

      fetch.mockImplementationOnce(() =>
        Promise.resolve({
          ok: true,
          json: () => Promise.resolve(mockGeoResponse)
        })
      );

      // londn (สะกดผิด) ไม่ตรงกับ London
      await expect(getWeather('londn')).rejects.toThrow(
        'City "londn" not found. Please check the spelling and try again.'
      );
    });
  });
});