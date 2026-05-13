import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(request: NextRequest) {
  try {
    // Get the first (and only) settings document, or create default one if it doesn't exist
    let settings = await prisma.settings.findFirst();
    
    if (!settings) {
      // Create default settings
      settings = await prisma.settings.create({
        data: {
          siteName: 'NextGen FarmingBD',
          siteNameEn: 'NextGen FarmingBD',
          contactEmail: 'info@nextgenfarmingbd.com',
          contactPhone: '+8801XXXXXXXXX',
          currency: 'BDT',
          currencySymbol: '৳',
          shippingCostInsideDhaka: 60,
          shippingCostOutsideDhaka: 150,
          freeShippingThreshold: 5000,
          bannerImage: '',
          tickerMessages: JSON.stringify([
            'প্রথম অর্ডারে ১০% ডিসকাউন্ট! কোড: NEXTGEN10',
            'সারা বাংলাদেশে ফ্রি ডেলিভারি (মিনিমাম ১৫০০/- অর্ডার)',
            '৫০% পর্যন্ত ছাড় সীমিত সময়ের জন্য',
            '১০০% খাঁটি পণ্যের নিশ্চয়তা বা টাকা ফেরত',
            'refer your friends and get rewards'
          ])
        }
      });
    }
    
    console.log('Fetched settings:', settings);
    console.log('Banner image from DB:', settings.bannerImage);
    console.log('Ticker messages from DB:', settings.tickerMessages);
    
    return NextResponse.json({ settings });
  } catch (error) {
    console.error('Error fetching settings:', error);
    return NextResponse.json({ error: 'Failed to fetch settings' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const settingsData = await request.json();
    
    console.log('Updating settings with data:', settingsData);
    console.log('Banner image in request:', settingsData.bannerImage);
    console.log('Ticker messages in request:', settingsData.tickerMessages);
    
    // Get existing settings
    let settings = await prisma.settings.findFirst();
    
    if (settings) {
      // Update existing settings
      settings = await prisma.settings.update({
        where: { id: settings.id },
        data: {
          siteName: settingsData.siteName,
          siteNameEn: settingsData.siteNameEn,
          siteDescription: settingsData.siteDescription,
          siteDescriptionEn: settingsData.siteDescriptionEn,
          logo: settingsData.logo,
          favicon: settingsData.favicon,
          bannerImage: settingsData.bannerImage || '',
          contactEmail: settingsData.contactEmail,
          contactPhone: settingsData.contactPhone,
          contactAddress: settingsData.contactAddress,
          socialFacebook: settingsData.socialFacebook,
          socialInstagram: settingsData.socialInstagram,
          socialTwitter: settingsData.socialTwitter,
          socialYoutube: settingsData.socialYoutube,
          currency: settingsData.currency,
          currencySymbol: settingsData.currencySymbol,
          taxRate: settingsData.taxRate,
          shippingCostInsideDhaka: settingsData.shippingCostInsideDhaka,
          shippingCostOutsideDhaka: settingsData.shippingCostOutsideDhaka,
          freeShippingThreshold: settingsData.freeShippingThreshold,
          maintenanceMode: settingsData.maintenanceMode,
          maintenanceMessage: settingsData.maintenanceMessage,
          seoTitle: settingsData.seoTitle,
          seoDescription: settingsData.seoDescription,
          seoKeywords: settingsData.seoKeywords,
          tickerMessages: settingsData.tickerMessages ? JSON.stringify(settingsData.tickerMessages) : settings.tickerMessages
        }
      });
    } else {
      // Create new settings if none exist
      settings = await prisma.settings.create({
        data: {
          ...settingsData,
          tickerMessages: settingsData.tickerMessages ? JSON.stringify(settingsData.tickerMessages) : JSON.stringify([])
        }
      });
    }
    
    console.log('Settings saved successfully:', settings);
    console.log('Banner image after save:', settings.bannerImage);
    console.log('Ticker messages after save:', settings.tickerMessages);
    
    return NextResponse.json({ settings });
  } catch (error) {
    console.error('Error updating settings:', error);
    return NextResponse.json({ error: 'Failed to update settings' }, { status: 500 });
  }
}
