import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    const name_en = searchParams.get('name_en');

    if (id) {
      // Get single category by ID
      const category = await prisma.category.findUnique({
        where: { id }
      });
      if (!category) {
        return NextResponse.json({ error: 'Category not found' }, { status: 404 });
      }
      return NextResponse.json({ category });
    }

    if (name_en) {
      // Get single category by name_en
      const category = await prisma.category.findUnique({
        where: { name_en }
      });
      if (!category) {
        return NextResponse.json({ error: 'Category not found' }, { status: 404 });
      }
      return NextResponse.json({ category });
    }

    const categories = await prisma.category.findMany({
      where: { isActive: true },
      orderBy: { name: 'asc' }
    });

    return NextResponse.json({ categories });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch categories' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const categoryData = await request.json();
    
    // Validate required fields
    const requiredFields = ['name', 'name_en', 'icon'];
    for (const field of requiredFields) {
      if (!categoryData[field]) {
        return NextResponse.json({ error: `Missing required field: ${field}` }, { status: 400 });
      }
    }

    // Convert arrays to JSON strings for storage
    const data = {
      ...categoryData,
      subcategories: categoryData.subcategories ? JSON.stringify(categoryData.subcategories) : '[]',
      variants: categoryData.variants ? JSON.stringify(categoryData.variants) : '[]'
    };

    const category = await prisma.category.create({
      data
    });
    
    return NextResponse.json(category, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to create category' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    const updateData = await request.json();

    if (!id) {
      return NextResponse.json({ error: 'Category ID is required' }, { status: 400 });
    }

    // Check if category exists
    const category = await prisma.category.findUnique({
      where: { id }
    });
    if (!category) {
      return NextResponse.json({ error: 'Category not found' }, { status: 404 });
    }

    // Convert arrays to JSON strings for storage
    const data = {
      ...updateData,
      subcategories: updateData.subcategories ? JSON.stringify(updateData.subcategories) : category.subcategories,
      variants: updateData.variants ? JSON.stringify(updateData.variants) : category.variants
    };

    const updatedCategory = await prisma.category.update({
      where: { id },
      data
    });
    
    return NextResponse.json(updatedCategory);
  } catch (error) {
    return NextResponse.json({ error: 'Failed to update category' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'Category ID is required' }, { status: 400 });
    }

    // Check if category exists
    const category = await prisma.category.findUnique({
      where: { id }
    });
    if (!category) {
      return NextResponse.json({ error: 'Category not found' }, { status: 404 });
    }

    await prisma.category.delete({
      where: { id }
    });
    
    return NextResponse.json({ message: 'Category deleted successfully' });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to delete category' }, { status: 500 });
  }
}
