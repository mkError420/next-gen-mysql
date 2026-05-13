import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const category = searchParams.get('category');
    const subcategory = searchParams.get('subcategory');
    const id = searchParams.get('id');
    const search = searchParams.get('search');
    const limit = searchParams.get('limit') ? parseInt(searchParams.get('limit')!) : undefined;
    const offset = parseInt(searchParams.get('offset') || '0');

    if (id) {
      // Get single product by ID
      const product = await prisma.product.findUnique({
        where: { id },
        include: {
          variants: true,
          reviews: true
        }
      });
      
      if (!product) {
        return NextResponse.json({ error: 'Product not found' }, { status: 404 });
      }

      return NextResponse.json(product);
    }

    // Build query
    const where: any = {};

    if (category) {
      where.category = category;
    }

    if (subcategory) {
      where.subcategory = subcategory;
    }

    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { name_en: { contains: search, mode: 'insensitive' } },
        { tags: { contains: search, mode: 'insensitive' } }
      ];
    }

    const [products, total] = await Promise.all([
      prisma.product.findMany({
        where,
        include: {
          variants: true
        },
        orderBy: { createdAt: 'desc' },
        take: limit,
        skip: offset
      }),
      prisma.product.count({ where })
    ]);

    return NextResponse.json({ 
      products,
      pagination: {
        total,
        limit: limit || total,
        offset,
        hasMore: limit ? offset + limit < total : false
      }
    });
  } catch (error) {
    console.error('Error fetching products:', error);
    return NextResponse.json({ error: 'Failed to fetch products' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const productData = await request.json();
    
    // Validate required fields
    const requiredFields = ['name', 'name_en', 'category', 'images'];
    for (const field of requiredFields) {
      if (!productData[field]) {
        return NextResponse.json({ error: `Missing required field: ${field}` }, { status: 400 });
      }
    }
    
    // Validate price based on hasVariants
    if (productData.hasVariants) {
      // When has variants, validate variants array and their prices
      if (!Array.isArray(productData.variants) || productData.variants.length === 0) {
        return NextResponse.json({ error: 'At least one variant is required when hasVariants is true' }, { status: 400 });
      }
      for (const variant of productData.variants) {
        if (!variant.price || variant.price <= 0) {
          return NextResponse.json({ error: 'All variants must have a valid price' }, { status: 400 });
        }
      }
    } else {
      // When no variants, validate main price
      if (!productData.price || productData.price <= 0) {
        return NextResponse.json({ error: 'Price is required and must be greater than 0' }, { status: 400 });
      }
    }
    
    // Validate images array
    if (!Array.isArray(productData.images) || productData.images.length === 0) {
      return NextResponse.json({ error: 'At least one image is required' }, { status: 400 });
    }

    // Convert arrays to JSON strings for storage
    const data = {
      ...productData,
      images: JSON.stringify(productData.images),
      imageAlts: productData.imageAlts ? JSON.stringify(productData.imageAlts) : null,
      galleryImages: productData.galleryImages ? JSON.stringify(productData.galleryImages) : null,
      galleryImageAlts: productData.galleryImageAlts ? JSON.stringify(productData.galleryImageAlts) : null,
      tags: productData.tags ? JSON.stringify(productData.tags) : null
    };

    const product = await prisma.product.create({
      data,
      include: {
        variants: true
      }
    });
    
    return NextResponse.json(product, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to create product' }, { status: 500 });
  }
}
