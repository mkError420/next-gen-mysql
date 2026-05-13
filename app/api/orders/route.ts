import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    const userId = searchParams.get('userId');
    const customerPhone = searchParams.get('customerPhone');
    const status = searchParams.get('status');
    const limit = parseInt(searchParams.get('limit') || '10');
    const offset = parseInt(searchParams.get('offset') || '0');

    // If ID is provided, fetch single order
    if (id) {
      const order = await prisma.order.findUnique({
        where: { id },
        include: {
          items: true,
          user: true
        }
      });
      if (!order) {
        return NextResponse.json({ error: 'Order not found' }, { status: 404 });
      }
      return NextResponse.json({ order });
    }

    // Build query for multiple orders
    const where: any = {};
    
    if (userId) {
      where.userId = userId;
    }
    
    if (customerPhone) {
      where.customerPhone = customerPhone;
    }
    
    if (status) {
      where.status = status;
    }

    const [orders, total] = await Promise.all([
      prisma.order.findMany({
        where,
        include: {
          items: true,
          user: true
        },
        orderBy: { createdAt: 'desc' },
        take: limit,
        skip: offset
      }),
      prisma.order.count({ where })
    ]);

    return NextResponse.json({ 
      orders,
      pagination: {
        total,
        limit,
        offset,
        hasMore: offset + limit < total
      }
    });
  } catch (error) {
    console.error('Error fetching orders:', error);
    return NextResponse.json({ error: 'Failed to fetch orders' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const orderData = await request.json();
    
    console.log('Received order data:', JSON.stringify(orderData, null, 2));
    
    // Generate order number if not provided
    if (!orderData.orderNumber) {
      const year = new Date().getFullYear();
      const phoneLast3 = orderData.customerPhone.slice(-3);
      const randomSuffix = Math.random().toString(36).substring(2, 7).toUpperCase();
      orderData.orderNumber = 'Next' + year + phoneLast3 + randomSuffix;
    }
    
    // Validate required fields
    const requiredFields = ['userId', 'customerName', 'customerPhone', 'items', 'totalAmount', 'shippingAddress', 'paymentMethod'];
    for (const field of requiredFields) {
      if (!orderData[field]) {
        console.error(`Missing required field: ${field}`);
        return NextResponse.json({ error: `Missing required field: ${field}` }, { status: 400 });
      }
    }

    // Validate items
    if (!Array.isArray(orderData.items) || orderData.items.length === 0) {
      console.error('Order must contain at least one item');
      return NextResponse.json({ error: 'Order must contain at least one item' }, { status: 400 });
    }

    // Convert shippingAddress to JSON string
    const data = {
      ...orderData,
      shippingAddress: JSON.stringify(orderData.shippingAddress)
    };

    const order = await prisma.order.create({
      data: {
        ...data,
        items: {
          create: orderData.items.map((item: any) => ({
            productId: item.productId,
            name: item.name,
            name_en: item.name_en,
            price: item.price,
            quantity: item.quantity,
            image: item.image
          }))
        }
      },
      include: {
        items: true,
        user: true
      }
    });

    console.log('Order created successfully:', order.id);
    console.log('Delivery charge saved:', order.deliveryCharge);
    return NextResponse.json(order, { status: 201 });
  } catch (error: any) {
    console.error('Error creating order:', error);
    console.error('Error details:', {
      message: error.message,
      name: error.name,
      stack: error.stack
    });
    return NextResponse.json({ 
      error: 'Failed to create order',
      details: error.message 
    }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    
    if (!id) {
      return NextResponse.json({ error: 'Order ID is required' }, { status: 400 });
    }
    
    const updateData = await request.json();
    
    // Convert shippingAddress to JSON string if provided
    const data = {
      ...updateData,
      shippingAddress: updateData.shippingAddress ? JSON.stringify(updateData.shippingAddress) : undefined
    };

    const order = await prisma.order.update({
      where: { id },
      data,
      include: {
        items: true,
        user: true
      }
    });
    
    if (!order) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }
    
    return NextResponse.json(order);
  } catch (error: any) {
    console.error('Error updating order:', error);
    return NextResponse.json({ error: 'Failed to update order' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    
    if (!id) {
      return NextResponse.json({ error: 'Order ID is required' }, { status: 400 });
    }
    
    const order = await prisma.order.delete({
      where: { id }
    });
    
    if (!order) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }
    
    return NextResponse.json({ message: 'Order deleted successfully' });
  } catch (error) {
    console.error('Error deleting order:', error);
    return NextResponse.json({ error: 'Failed to delete order' }, { status: 500 });
  }
}
