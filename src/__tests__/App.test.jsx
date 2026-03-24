import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../App.jsx';

// Mock the weatherService module
jest.mock('../weatherService.js', () => ({
  __esModule: true,
  default: jest.fn()
}));

import getWeather from '../weatherService.js';

describe('App Component', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('การแสดงผลเริ่มต้น', () => {
    test('ควรแสดง title และ form elements', () => {
      render(<App />);

      expect(screen.getByText('Weather App')).toBeInTheDocument();
      expect(screen.getByPlaceholderText('Enter city name')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Get Weather' })).toBeInTheDocument();
    });
  });

  describe('กรณีทดสอบ: การส่งข้อมูลที่ถูกต้อง', () => {
    test('ควรแสดงข้อมูลสภาพอากาศเมื่อใส่ชื่อเมืองที่ถูกต้อง', async () => {
      const mockWeatherData = {
        city: 'Bangkok',
        temperature: 32.5,
        description: 'Mainly clear'
      };

      getWeather.mockResolvedValue(mockWeatherData);

      render(<App />);

      const input = screen.getByPlaceholderText('Enter city name');
      const button = screen.getByRole('button', { name: 'Get Weather' });

      await userEvent.type(input, 'Bangkok');
      await userEvent.click(button);

      await waitFor(() => {
        expect(screen.getByText('Weather in Bangkok')).toBeInTheDocument();
        expect(screen.getByText('Temperature: 32.5°C')).toBeInTheDocument();
        expect(screen.getByText('Condition: Mainly clear')).toBeInTheDocument();
      });

      expect(getWeather).toHaveBeenCalledWith('Bangkok');
      expect(getWeather).toHaveBeenCalledTimes(1);
    });

    test('ควรแสดงข้อมูลสภาพอากาศเมื่อใส่ชื่อเมืองอื่นๆ', async () => {
      const mockWeatherData = {
        city: 'London',
        temperature: 15.2,
        description: 'Slight rain'
      };

      getWeather.mockResolvedValue(mockWeatherData);

      render(<App />);

      const input = screen.getByPlaceholderText('Enter city name');
      const button = screen.getByRole('button', { name: 'Get Weather' });

      await userEvent.type(input, 'London');
      await userEvent.click(button);

      await waitFor(() => {
        expect(screen.getByText('Weather in London')).toBeInTheDocument();
        expect(screen.getByText('Temperature: 15.2°C')).toBeInTheDocument();
        expect(screen.getByText('Condition: Slight rain')).toBeInTheDocument();
      });
    });
  });

  describe('กรณีทดสอบ: การส่งข้อมูลที่ไม่ถูกต้อง', () => {
    test('ควรแสดงข้อความ error เมื่อใส่ชื่อเมืองที่ไม่มีอยู่จริง', async () => {
      const errorMessage = 'City "NonExistentCity" not found. Please check the spelling and try again.';
      getWeather.mockRejectedValue(new Error(errorMessage));

      render(<App />);

      const input = screen.getByPlaceholderText('Enter city name');
      const button = screen.getByRole('button', { name: 'Get Weather' });

      await userEvent.type(input, 'NonExistentCity');
      await userEvent.click(button);

      await waitFor(() => {
        expect(screen.getByText(errorMessage)).toBeInTheDocument();
      });

      // ตรวจสอบว่าข้อมูลสภาพอากาศไม่แสดง
      expect(screen.queryByText(/Weather in/)).not.toBeInTheDocument();
    });

    test('ควรแสดงข้อความ error เมื่อเกิด network error', async () => {
      const errorMessage = 'Network error: Please check your internet connection and try again.';
      getWeather.mockRejectedValue(new Error(errorMessage));

      render(<App />);

      const input = screen.getByPlaceholderText('Enter city name');
      const button = screen.getByRole('button', { name: 'Get Weather' });

      await userEvent.type(input, 'Bangkok');
      await userEvent.click(button);

      await waitFor(() => {
        expect(screen.getByText(errorMessage)).toBeInTheDocument();
      });
    });
  });

  describe('กรณีทดสอบ: การไม่ใส่ข้อมูล (Empty input)', () => {
    test('ควรแสดงข้อความ error เมื่อไม่ใส่ข้อมูลใดๆ', async () => {
      render(<App />);

      const button = screen.getByRole('button', { name: 'Get Weather' });

      await userEvent.click(button);

      await waitFor(() => {
        expect(screen.getByText('Please enter a city name.')).toBeInTheDocument();
      });

      expect(getWeather).toHaveBeenCalledWith('');
    });

    test('ควรแสดงข้อความ error เมื่อใส่แต่ whitespace', async () => {
      render(<App />);

      const input = screen.getByPlaceholderText('Enter city name');
      const button = screen.getByRole('button', { name: 'Get Weather' });

      await userEvent.type(input, '   ');
      await userEvent.click(button);

      await waitFor(() => {
        expect(screen.getByText('Please enter a city name.')).toBeInTheDocument();
      });

      expect(getWeather).toHaveBeenCalledWith('   ');
    });
  });

  describe('กรณีทดสอบ: สถานะการโหลด (Loading state)', () => {
    test('ควรแสดง "Loading..." ขณะกำลังเรียก API', async () => {
      // สร้าง mock ที่ใช้เวลานาน
      getWeather.mockImplementation(() =>
        new Promise(resolve => setTimeout(() => resolve({
          city: 'Bangkok',
          temperature: 30,
          description: 'Clear sky'
        }), 100))
      );

      render(<App />);

      const input = screen.getByPlaceholderText('Enter city name');
      const button = screen.getByRole('button', { name: 'Get Weather' });

      await userEvent.type(input, 'Bangkok');
      await userEvent.click(button);

      // ตรวจสอบว่าปุ่มแสดง "Loading..." ขณะกำลังโหลด
      expect(screen.getByRole('button', { name: 'Loading...' })).toBeInTheDocument();

      // รอให้ API เสร็จสิ้น
      await waitFor(() => {
        expect(screen.getByText('Weather in Bangkok')).toBeInTheDocument();
      });

      // ตรวจสอบว่าปุ่มกลับไปแสดง "Get Weather" อีกครั้ง
      expect(screen.getByRole('button', { name: 'Get Weather' })).toBeInTheDocument();
    });

    test('ควร disable ปุ่มขณะกำลังโหลด', async () => {
      getWeather.mockImplementation(() =>
        new Promise(resolve => setTimeout(() => resolve({
          city: 'Bangkok',
          temperature: 30,
          description: 'Clear sky'
        }), 100))
      );

      render(<App />);

      const input = screen.getByPlaceholderText('Enter city name');
      const button = screen.getByRole('button', { name: 'Get Weather' });

      await userEvent.type(input, 'Bangkok');
      await userEvent.click(button);

      // ตรวจสอบว่าปุ่มถูก disable ขณะกำลังโหลด
      expect(button).toBeDisabled();

      // รอให้ API เสร็จสิ้น
      await waitFor(() => {
        expect(screen.getByText('Weather in Bangkok')).toBeInTheDocument();
      });

      // ตรวจสอบว่าปุ่มถูก enable อีกครั้ง
      expect(button).not.toBeDisabled();
    });
  });

  describe('กรณีทดสอบ: การจัดการ error และการแสดงผลซ้ำ', () => {
    test('ควรเคลียร์ข้อมูลเดิมทุกครั้งเมื่อส่ง form ใหม่', async () => {
      // ครั้งแรก: สำเร็จ
      getWeather.mockResolvedValueOnce({
        city: 'Bangkok',
        temperature: 30,
        description: 'Clear sky'
      });

      // ครั้งที่สอง: สำเร็จด้วยเมืองอื่น
      getWeather.mockResolvedValueOnce({
        city: 'London',
        temperature: 15,
        description: 'Partly cloudy'
      });

      render(<App />);

      const input = screen.getByPlaceholderText('Enter city name');
      const button = screen.getByRole('button', { name: 'Get Weather' });

      // ส่งข้อมูลครั้งแรก
      await userEvent.type(input, 'Bangkok');
      await userEvent.click(button);

      await waitFor(() => {
        expect(screen.getByText('Weather in Bangkok')).toBeInTheDocument();
        expect(screen.getByText('Temperature: 30°C')).toBeInTheDocument();
        expect(screen.getByText('Condition: Clear sky')).toBeInTheDocument();
      });

      // ส่งข้อมูลครั้งที่สอง (ควรเคลียร์ข้อมูลเดิม)
      await userEvent.clear(input);
      await userEvent.type(input, 'London');
      await userEvent.click(button);

      // ตรวจสอบว่าข้อมูลเดิมหายไปและแสดงข้อมูลใหม่
      await waitFor(() => {
        expect(screen.queryByText('Weather in Bangkok')).not.toBeInTheDocument();
        expect(screen.queryByText('Temperature: 30°C')).not.toBeInTheDocument();
        expect(screen.queryByText('Condition: Clear sky')).not.toBeInTheDocument();

        expect(screen.getByText('Weather in London')).toBeInTheDocument();
        expect(screen.getByText('Temperature: 15°C')).toBeInTheDocument();
        expect(screen.getByText('Condition: Partly cloudy')).toBeInTheDocument();
      });
    });

    test('ควรเคลียร์ error และ weather data เมื่อส่ง form ใหม่', async () => {
      // ครั้งแรก: error
      getWeather.mockRejectedValueOnce(new Error('City not found'));

      // ครั้งที่สอง: สำเร็จ
      getWeather.mockResolvedValueOnce({
        city: 'Bangkok',
        temperature: 30,
        description: 'Clear sky'
      });

      render(<App />);

      const input = screen.getByPlaceholderText('Enter city name');
      const button = screen.getByRole('button', { name: 'Get Weather' });

      // ส่งข้อมูลที่ error ก่อน
      await userEvent.type(input, 'InvalidCity');
      await userEvent.click(button);

      await waitFor(() => {
        expect(screen.getByText('City not found')).toBeInTheDocument();
      });

      // ส่งข้อมูลใหม่ที่สำเร็จ (ควรเคลียร์ error และ weather data)
      await userEvent.clear(input);
      await userEvent.type(input, 'Bangkok');
      await userEvent.click(button);

      await waitFor(() => {
        expect(screen.queryByText('City not found')).not.toBeInTheDocument();
        expect(screen.getByText('Weather in Bangkok')).toBeInTheDocument();
      });
    });

    test('ควรล้าง weather data เมื่อเกิด error ในครั้งถัดไป', async () => {
      // ครั้งแรก: สำเร็จ
      getWeather.mockResolvedValueOnce({
        city: 'Bangkok',
        temperature: 30,
        description: 'Clear sky'
      });

      // ครั้งที่สอง: error
      getWeather.mockRejectedValueOnce(new Error('Network error'));

      render(<App />);

      const input = screen.getByPlaceholderText('Enter city name');
      const button = screen.getByRole('button', { name: 'Get Weather' });

      // ส่งข้อมูลที่สำเร็จก่อน
      await userEvent.type(input, 'Bangkok');
      await userEvent.click(button);

      await waitFor(() => {
        expect(screen.getByText('Weather in Bangkok')).toBeInTheDocument();
      });

      // ส่งข้อมูลใหม่ที่ error
      await userEvent.clear(input);
      await userEvent.type(input, 'AnotherCity');
      await userEvent.click(button);

      await waitFor(() => {
        expect(screen.queryByText('Weather in Bangkok')).not.toBeInTheDocument();
        expect(screen.getByText('Network error')).toBeInTheDocument();
      });
    });
  });

  describe('กรณีทดสอบ: การส่ง form ด้วย Enter key', () => {
    test('ควรเรียก API เมื่อกด Enter ใน input field', async () => {
      const mockWeatherData = {
        city: 'Tokyo',
        temperature: 25.5,
        description: 'Partly cloudy'
      };

      getWeather.mockResolvedValue(mockWeatherData);

      render(<App />);

      const input = screen.getByPlaceholderText('Enter city name');

      await userEvent.type(input, 'Tokyo{enter}');

      await waitFor(() => {
        expect(screen.getByText('Weather in Tokyo')).toBeInTheDocument();
      });

      expect(getWeather).toHaveBeenCalledWith('Tokyo');
    });
  });

  describe('กรณีทดสอบ: Edge cases', () => {
    test('ควรจัดการกับชื่อเมืองที่มี special characters', async () => {
      const mockWeatherData = {
        city: 'München',
        temperature: 18.5,
        description: 'Overcast'
      };

      getWeather.mockResolvedValue(mockWeatherData);

      render(<App />);

      const input = screen.getByPlaceholderText('Enter city name');
      const button = screen.getByRole('button', { name: 'Get Weather' });

      await userEvent.type(input, 'München');
      await userEvent.click(button);

      await waitFor(() => {
        expect(screen.getByText('Weather in München')).toBeInTheDocument();
      });
    });

    test('ควรจัดการกับชื่อเมืองที่มี space', async () => {
      const mockWeatherData = {
        city: 'New York',
        temperature: 22.1,
        description: 'Clear sky'
      };

      getWeather.mockResolvedValue(mockWeatherData);

      render(<App />);

      const input = screen.getByPlaceholderText('Enter city name');
      const button = screen.getByRole('button', { name: 'Get Weather' });

      await userEvent.type(input, 'New York');
      await userEvent.click(button);

      await waitFor(() => {
        expect(screen.getByText('Weather in New York')).toBeInTheDocument();
      });
    });
  });
});