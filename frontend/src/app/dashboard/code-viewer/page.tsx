'use client';

import React, { useState } from 'react';
import { Header } from '@/components/Header';
import { FileCode2, Zap, AlertTriangle, CheckCircle2, ChevronRight, Copy } from 'lucide-react';

const DEMO_FILES = [
  {
    name: 'OrderService.java',
    path: 'src/main/java/com/shopsphere/service/OrderService.java',
    language: 'java',
    affectedLines: [25, 26, 27, 35, 36, 37],
    code: `package com.shopsphere.service;

import com.shopsphere.model.Order;
import com.shopsphere.model.OrderItem;
import com.shopsphere.model.Payment;
import com.shopsphere.repository.OrderRepository;
import com.shopsphere.repository.InventoryRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.List;

@Service
public class OrderService {

    private final OrderRepository orderRepository;
    private final PaymentService paymentService;
    private final InventoryService inventoryService;
    private final NotificationService notificationService;
    private final InventoryRepository inventoryRepository;

    public OrderService(OrderRepository orderRepository,
                        PaymentService paymentService,
                        InventoryService inventoryService,
                        NotificationService notificationService,
                        InventoryRepository inventoryRepository) {
        this.orderRepository = orderRepository;
        this.paymentService = paymentService;
        this.inventoryService = inventoryService;
        this.notificationService = notificationService;
        this.inventoryRepository = inventoryRepository;
    }

    @Transactional
    public Order processOrder(Long userId, List<OrderItem> items, Double totalAmount, String paymentMethod) {
        // [PERF-0001] N+1 Query: Iterating over individual items to fetch stock
        for (OrderItem item : items) {
            var stock = inventoryRepository.findByProductId(item.getProductId());
            if (stock == null || stock.getQuantity() < item.getQuantity()) {
                throw new IllegalStateException("Insufficient inventory: " + item.getProductId());
            }
            inventoryService.deductStock(item.getProductId(), item.getQuantity());
        }

        Order order = new Order(userId, totalAmount, "PENDING");
        Order savedOrder = orderRepository.save(order);

        // Process payment synchronously
        Payment payment = paymentService.processPayment(savedOrder.getId(), totalAmount, paymentMethod);
        if ("SUCCESS".equals(payment.getStatus())) {
            savedOrder.setStatus("CONFIRMED");
            orderRepository.save(savedOrder);
            notificationService.sendOrderConfirmation(userId, savedOrder.getId());
        }

        return savedOrder;
    }
}`,
  },
  {
    name: 'CheckoutButton.tsx',
    path: 'frontend/src/components/CheckoutButton.tsx',
    language: 'typescript',
    affectedLines: [11, 12, 13, 14, 15],
    code: `import React, { useState } from 'react';
import axios from 'axios';

export const CheckoutButton: React.FC<{ items: any[]; total: number }> = ({ items, total }) => {
  const [loading, setLoading] = useState(false);
  const [orderStatus, setOrderStatus] = useState<string | null>(null);

  const handleCheckout = async () => {
    try {
      setLoading(true);
      // Downstream API Dependency on OrderController checkout endpoint
      const response = await axios.post('/api/v1/orders/checkout', {
        userId: 101,
        items: items,
        totalAmount: total
      });
      setOrderStatus('CONFIRMED');
    } catch (err) {
      setOrderStatus('FAILED');
    } finally {
      setLoading(false);
    }
  };

  return (
    <button onClick={handleCheckout} disabled={loading}>
      {loading ? 'Processing...' : 'Pay & Confirm Order'}
    </button>
  );
};`,
  },
];

export default function CodeViewerPage() {
  const [selectedFile, setSelectedFile] = useState(DEMO_FILES[0]);
  const lines = selectedFile.code.split('\n');

  return (
    <div className="flex-1 pb-16">
      <Header
        title="AST Code Viewer & Impact Annotator"
        subtitle="Syntax Highlighting with Highlighted Ripple Lines and Static Findings"
      />

      <div className="p-8 max-w-7xl mx-auto space-y-6">
        {/* File Tabs */}
        <div className="flex items-center gap-2 border-b border-border pb-3">
          {DEMO_FILES.map((f) => {
            const isSelected = selectedFile.name === f.name;
            return (
              <button
                key={f.name}
                onClick={() => setSelectedFile(f)}
                className={`px-3.5 py-2 rounded-lg text-xs font-mono transition-all flex items-center gap-2 ${
                  isSelected
                    ? 'bg-card text-accent border border-accent/40 font-bold shadow-sm'
                    : 'bg-secondary text-secondaryText hover:text-primaryText border border-border'
                }`}
              >
                <FileCode2 className="w-3.5 h-3.5" />
                <span>{f.name}</span>
                <span className="text-[10px] text-mutedText">({f.affectedLines.length} marked lines)</span>
              </button>
            );
          })}
        </div>

        {/* Code Canvas */}
        <div className="rounded-2xl bg-card border border-border overflow-hidden shadow-2xl font-mono text-xs">
          <div className="p-3 bg-secondary border-b border-border flex items-center justify-between text-[11px] text-mutedText">
            <span>{selectedFile.path}</span>
            <div className="flex items-center gap-2">
              <span className="flex items-center gap-1 text-warning">
                <span className="w-2 h-2 rounded-full bg-warning" />
                <span>Impacted Lines</span>
              </span>
            </div>
          </div>

          <div className="p-4 overflow-x-auto divide-y divide-border/20">
            {lines.map((line, idx) => {
              const lineNum = idx + 1;
              const isAffected = selectedFile.affectedLines.includes(lineNum);

              return (
                <div
                  key={lineNum}
                  className={`flex items-start py-0.5 px-2 rounded ${
                    isAffected ? 'bg-warning/15 border-l-2 border-warning text-primaryText font-semibold' : 'text-secondaryText'
                  }`}
                >
                  <span className="w-10 text-mutedText/60 select-none text-[11px] text-right pr-4 shrink-0">
                    {lineNum}
                  </span>
                  <span className="whitespace-pre flex-1">{line}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
