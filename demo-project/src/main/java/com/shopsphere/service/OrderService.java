package com.shopsphere.service;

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
        // High coupling: coordinates inventory, payment, notification, and database updates
        for (OrderItem item : items) {
            // Potential N+1 performance smell: individual database query inside loop
            var stock = inventoryRepository.findByProductId(item.getProductId());
            if (stock == null || stock.getQuantity() < item.getQuantity()) {
                throw new IllegalStateException("Insufficient inventory for product: " + item.getProductId());
            }
            inventoryService.deductStock(item.getProductId(), item.getQuantity());
        }

        Order order = new Order(userId, totalAmount, "PENDING");
        Order savedOrder = orderRepository.save(order);

        Payment payment = paymentService.processPayment(savedOrder.getId(), totalAmount, paymentMethod);
        if ("SUCCESS".equals(payment.getStatus())) {
            savedOrder.setStatus("CONFIRMED");
            orderRepository.save(savedOrder);
            notificationService.sendOrderConfirmation(userId, savedOrder.getId());
        } else {
            savedOrder.setStatus("FAILED");
            orderRepository.save(savedOrder);
        }

        return savedOrder;
    }

    public Order getOrderById(Long orderId) {
        return orderRepository.findById(orderId).orElse(null);
    }
}
